# Troubleshooting

## `openssl` is not recognized

Install OpenSSL through an approved local package source, reopen the terminal, verify `openssl version`, and rerun the generation script. Do not paste private-key contents into chat or tickets.

## PowerShell script execution is blocked

Use the one-invocation command:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\generate-cert.ps1
```

This does not change the machine-wide policy. Alternatively use the documented OpenSSL command/script.

## Certificate or key files are missing

Run the generation script from the project. The server intentionally fails instead of starting a misleading HTTPS endpoint. Confirm `certs/localhost-cert.pem` and `certs/localhost-key.pem` exist, without displaying the key.

## Browser shows a certificate warning

The default certificate is self-signed, so the warning is expected. Inspect its subject and SANs. Use a local test exception only for this project, or generate a local trusted certificate with mkcert. Never ignore certificate warnings on real sites.

## `EADDRINUSE` for port 8080 or 8443

Stop the other local development process or identify it using the operating-system process tools. Do not expose EduShield on another public interface just to avoid the conflict.

## Browser cannot connect

Confirm Node printed both URLs, the server process is running, and the address includes `127.0.0.1` and the correct port. Check that a local firewall or another process is not interfering.

## No loopback interface in Wireshark

On Windows, verify Npcap was installed with loopback support. Run Node and Wireshark on the same Windows host for the first rehearsal. Do not assume a WSL server will appear on the Windows loopback adapter.

## Capture is empty

Start capture before submitting the form, select the Npcap loopback adapter, generate fresh browser traffic, and use `tcp.port == 8080` or `tcp.port == 8443`.

## HTTP is not decoded

Use `tcp.port == 8080`, select a packet, and choose **Follow → TCP Stream**. If required, use **Analyze → Decode As…** to map the port to HTTP. `http.request.method == "POST"` may otherwise return no results.

## HTTPS is not decoded as TLS on port 8443

Use `tcp.port == 8443`, then **Analyze → Decode As…** and map TCP 8443 to TLS. The application data should still remain unreadable in an ordinary capture without session secrets.

## TLS 1.3 handshake fails

Check `node -v`, OpenSSL, and browser versions. The server intentionally does not downgrade. Upgrade the local toolchain or document the incompatibility; do not weaken the server to an older TLS version.

## WSL Node and Windows Wireshark do not agree

Use Windows-native Node, browser, and Wireshark for the initial demonstration. Add WSL networking complexity only after the simple same-host loopback workflow works.

## Distinguishing encryption from trust

Encryption protects data in transit. Certificate trust helps the browser decide whether it is talking to the intended server. A self-signed certificate may allow a locally bypassed encrypted connection without proving normal browser trust.

## LAN mode refuses to start

LAN mode requires both:

```text
EDUSHIELD_LAN_LAB=1
EDUSHIELD_HOST=<actual hotspot IPv4 address>
```

The host must be a valid non-loopback IPv4 address. Wildcards such as `0.0.0.0` are deliberately rejected. Without `EDUSHIELD_LAN_LAB=1`, the server always binds to `127.0.0.1`.

## Laptop B cannot connect

Confirm both laptops are connected to the same phone hotspot, use the Wi-Fi adapter's actual IPv4 address, and check that the phone hotspot permits client-to-client traffic. Confirm Node printed LAN URLs and that ports 8080 and 8443 are permitted by narrow Windows/Hyper-V firewall rules if needed. Do not expose the service publicly or disable the firewall globally.

## WSL2 LAN networking

WSL2 commonly uses NAT. On supported Windows 11 22H2 or later, mirrored networking may be configured in `%UserProfile%\.wslconfig`:

```ini
[wsl2]
networkingMode=mirrored
```

Merge with an existing `[wsl2]` section, run `wsl --shutdown`, and reopen WSL. If this is unavailable, use Windows-native Node.js for the initial LAN test or follow a carefully scoped port-forwarding setup. Do not claim LAN reachability until Laptop B connects.

## LAN certificate warning

Regenerate with the actual LAN address:

```bash
EDUSHIELD_CERT_IP=192.168.43.120 bash ./scripts/generate-cert.sh
```

Replace the example address. The certificate will contain that IP as a SAN, but the default certificate remains self-signed and may not be trusted by Laptop B.
