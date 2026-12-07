<?php
/**
 * Minimal Firestore REST client authenticated with a Google service account.
 * No Composer / SDK required — works on standard cPanel PHP with openssl + curl.
 */
declare(strict_types=1);

/** Marker for Firestore timestamp values. */
final class FsTimestamp
{
    public string $iso;
    public function __construct(?int $unix = null)
    {
        $this->iso = gmdate('Y-m-d\TH:i:s\Z', $unix ?? time());
    }
}

final class Firestore
{
    private string $projectId;
    private array $serviceAccount;

    public function __construct(string $projectId, string $serviceAccountPath)
    {
        if (!is_readable($serviceAccountPath)) {
            throw new RuntimeException('Service account file not readable');
        }
        $sa = json_decode((string) file_get_contents($serviceAccountPath), true);
        if (!is_array($sa) || empty($sa['client_email']) || empty($sa['private_key'])) {
            throw new RuntimeException('Invalid service account JSON');
        }
        $this->projectId = $projectId;
        $this->serviceAccount = $sa;
    }

    private function base(): string
    {
        return 'https://firestore.googleapis.com/v1/projects/' . rawurlencode($this->projectId) . '/databases/(default)/documents';
    }

    public function docName(string $path): string
    {
        return 'projects/' . $this->projectId . '/databases/(default)/documents/' . $path;
    }

    /** OAuth2 access token via signed JWT (cached ~55 min in temp dir). */
    private function accessToken(): string
    {
        $cache = sys_get_temp_dir() . '/foodies_gtoken_' . hash('sha256', $this->serviceAccount['client_email']) . '.json';
        if (is_readable($cache)) {
            $saved = json_decode((string) file_get_contents($cache), true);
            if (is_array($saved) && ($saved['exp'] ?? 0) > time() + 60) {
                return $saved['token'];
            }
        }

        $now = time();
        $b64 = static fn(string $s): string => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
        $header = $b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $claims = $b64(json_encode([
            'iss'   => $this->serviceAccount['client_email'],
            'scope' => 'https://www.googleapis.com/auth/datastore',
            'aud'   => 'https://oauth2.googleapis.com/token',
            'iat'   => $now,
            'exp'   => $now + 3600,
        ]));
        $signature = '';
        if (!openssl_sign("$header.$claims", $signature, $this->serviceAccount['private_key'], OPENSSL_ALGO_SHA256)) {
            throw new RuntimeException('Could not sign service account JWT');
        }
        $jwt = "$header.$claims." . $b64($signature);

        $res = http_request('POST', 'https://oauth2.googleapis.com/token',
            ['Content-Type: application/x-www-form-urlencoded'],
            http_build_query(['grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $jwt]));
        if ($res['status'] !== 200 || empty($res['body']['access_token'])) {
            throw new RuntimeException('Google token exchange failed: ' . substr($res['raw'], 0, 300));
        }
        $token = $res['body']['access_token'];
        $tmp = $cache . '.' . bin2hex(random_bytes(4));
        if (@file_put_contents($tmp, json_encode(['token' => $token, 'exp' => $now + (int) ($res['body']['expires_in'] ?? 3600)])) !== false) {
            @chmod($tmp, 0600);
            @rename($tmp, $cache);
        }
        return $token;
    }

    private function call(string $method, string $url, $body = null): array
    {
        $res = http_request($method, $url, [
            'Authorization: Bearer ' . $this->accessToken(),
            'Content-Type: application/json',
        ], $body);
        return $res;
    }

    /** @return array{fields:array, updateTime:string, name:string}|null */
    public function get(string $path): ?array
    {
        $res = $this->call('GET', $this->base() . '/' . $path);
        if ($res['status'] === 404) {
            return null;
        }
        if ($res['status'] !== 200) {
            throw new RuntimeException("Firestore GET $path failed ({$res['status']})");
        }
        return [
            'name'       => $res['body']['name'],
            'updateTime' => $res['body']['updateTime'],
            'fields'     => self::decodeFields($res['body']['fields'] ?? []),
        ];
    }

    /** Fetch many docs at once. @return array<string, array|null> keyed by doc path */
    public function batchGet(array $paths): array
    {
        if (!$paths) {
            return [];
        }
        $res = $this->call('POST', $this->base() . ':batchGet', [
            'documents' => array_map([$this, 'docName'], array_values($paths)),
        ]);
        if ($res['status'] !== 200 || !is_array($res['body'])) {
            throw new RuntimeException('Firestore batchGet failed (' . $res['status'] . ')');
        }
        $out = array_fill_keys($paths, null);
        $prefix = $this->docName('');
        foreach ($res['body'] as $entry) {
            if (isset($entry['found'])) {
                $path = substr($entry['found']['name'], strlen($prefix));
                $out[$path] = self::decodeFields($entry['found']['fields'] ?? []);
            }
        }
        return $out;
    }

    /**
     * Atomic multi-document write.
     * @return bool false when a precondition failed (document changed concurrently)
     */
    public function commit(array $writes): bool
    {
        $res = $this->call('POST', $this->base() . ':commit', ['writes' => $writes]);
        if ($res['status'] === 200) {
            return true;
        }
        $statusText = $res['body']['error']['status'] ?? '';
        if (in_array($statusText, ['FAILED_PRECONDITION', 'ABORTED'], true)) {
            return false;
        }
        throw new RuntimeException('Firestore commit failed: ' . substr($res['raw'], 0, 400));
    }

    public function set(string $path, array $data): bool
    {
        return $this->commit([
            [
                'update' => [
                    'name'   => $this->docName($path),
                    'fields' => self::encodeFields($data),
                ],
            ],
        ]);
    }

    public function delete(string $path): bool
    {
        return $this->commit([
            ['delete' => $this->docName($path)],
        ]);
    }

    /**
     * Generate an RS256 signed Firebase Custom Auth Token JWT.
     * Clients can exchange this directly using signInWithCustomToken(auth, token).
     */
    public function createCustomToken(string $uid, array $claims = []): string
    {
        $now = time();
        $b64 = static fn(string $s): string => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
        $header = $b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $payload = [
            'iss'   => $this->serviceAccount['client_email'],
            'sub'   => $this->serviceAccount['client_email'],
            'aud'   => 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
            'iat'   => $now,
            'exp'   => $now + 3600,
            'uid'   => $uid,
        ];
        if (!empty($claims)) {
            $payload['claims'] = $claims;
        }
        $claimsEncoded = $b64(json_encode($payload));
        $signature = '';
        if (!openssl_sign("$header.$claimsEncoded", $signature, $this->serviceAccount['private_key'], OPENSSL_ALGO_SHA256)) {
            throw new RuntimeException('Could not sign Firebase custom token JWT');
        }
        return "$header.$claimsEncoded." . $b64($signature);
    }

    /* ---------------- value encoding ---------------- */

    public static function encode($v): array
    {
        if ($v instanceof FsTimestamp) return ['timestampValue' => $v->iso];
        if ($v === null) return ['nullValue' => null];
        if (is_bool($v)) return ['booleanValue' => $v];
        if (is_int($v)) return ['integerValue' => (string) $v];
        if (is_float($v)) return ['doubleValue' => $v];
        if (is_string($v)) return ['stringValue' => $v];
        if (is_array($v)) {
            if ($v === [] || array_keys($v) === range(0, count($v) - 1)) {
                return ['arrayValue' => ['values' => array_map([self::class, 'encode'], $v)]];
            }
            return ['mapValue' => ['fields' => self::encodeFields($v)]];
        }
        throw new InvalidArgumentException('Unsupported Firestore value type');
    }

    public static function encodeFields(array $data): array
    {
        $out = [];
        foreach ($data as $k => $v) {
            $out[$k] = self::encode($v);
        }
        return $out;
    }

    public static function decode(array $v)
    {
        if (array_key_exists('nullValue', $v)) return null;
        if (isset($v['booleanValue'])) return (bool) $v['booleanValue'];
        if (isset($v['integerValue'])) return (int) $v['integerValue'];
        if (isset($v['doubleValue'])) return (float) $v['doubleValue'];
        if (isset($v['stringValue'])) return (string) $v['stringValue'];
        if (isset($v['timestampValue'])) return (string) $v['timestampValue'];
        if (isset($v['mapValue'])) return self::decodeFields($v['mapValue']['fields'] ?? []);
        if (isset($v['arrayValue'])) return array_map([self::class, 'decode'], $v['arrayValue']['values'] ?? []);
        return null;
    }

    public static function decodeFields(array $fields): array
    {
        $out = [];
        foreach ($fields as $k => $v) {
            $out[$k] = self::decode($v);
        }
        return $out;
    }
}
