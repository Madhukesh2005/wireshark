# EduShield Classroom Runbook

This seven-minute runbook is a controlled demonstration, not a real credential test. Use only fictional values and the team's own localhost traffic.

For a three-device rehearsal, Laptop A runs the server and Wireshark, Laptop B submits the forms, and the phone provides the shared hotspot. First validate the localhost flow; then opt into LAN mode only after configuring the actual hotspot IPv4 address.

See the [EduShield LAN architecture diagram](./edushield-lan-architecture.svg) for the complete network, server, capture, and HTTP/HTTPS data-flow view.

## Before class

1. Run `npm run check`.
2. Generate the certificate.
3. Start `npm start`.
4. Confirm both URLs load.
5. Rehearse on the same Windows host where Wireshark and Npcap will run.
6. Prepare screenshots as a fallback, but do not claim they are live evidence.
7. If using LAN mode, generate the certificate with `EDUSHIELD_CERT_IP=<Laptop-A-hotspot-IPv4>` and start with `EDUSHIELD_LAN_LAB=1 EDUSHIELD_HOST=<Laptop-A-hotspot-IPv4>`.

## Team roles

### Student 1 — Browser operator

Open both pages, identify the mode label, submit only fictional values, inspect the certificate UI, and narrate what the page says.

### Student 2 — Wireshark operator

Select the Npcap loopback adapter, start capture before submissions, apply `tcp.port == 8080` and `tcp.port == 8443`, and use Follow TCP Stream for HTTP.

### Student 3 — Server/TLS explainer

Start/stop Node, explain the routes, localhost binding, certificate trust, TLS 1.3 handshake, and the limitations of the result.

## LAN first milestone

1. Connect Laptop A and Laptop B to the same phone hotspot.
2. On Laptop A, find the hotspot Wi-Fi IPv4 address with `ipconfig`.
3. Generate the certificate with that address in `EDUSHIELD_CERT_IP`.
4. Start LAN mode with `EDUSHIELD_LAN_LAB=1` and `EDUSHIELD_HOST` set to the same address.
5. Open `http://<Laptop-A-IP>:8080/` on Laptop B.
6. Submit fictional values.
7. Capture on Laptop A's hotspot Wi-Fi adapter with `tcp.port == 8080`.
8. Use **Follow → TCP Stream** and verify the fictional form values are readable.
9. Repeat at `https://<Laptop-A-IP>:8443/` with `tcp.port == 8443`.

The separate-device connection, firewall configuration, and Wireshark result must be recorded only after they are actually observed. A self-signed certificate warning on Laptop B is expected unless a trusted local certificate has been deliberately configured.

## Seven-minute script

### 0:00–1:00 — Context

Explain that the application uses no accounts or persistence. It sends fictional form values to two local listeners so packet behavior can be compared.

### 1:00–2:30 — HTTP

Open `http://127.0.0.1:8080/`. Point out `UNSECURED HTTP` and the warning. Submit `demo_student` and `demo-only-123`. Filter Wireshark with `tcp.port == 8080`, then choose **Follow → TCP Stream**. Show that the fictional request body is readable.

Say: “This controlled HTTP request has no transport encryption. A party able to capture this traffic can read the application data.”

### 2:30–4:30 — HTTPS/TLS 1.3

Open `https://127.0.0.1:8443/`. Explain any self-signed certificate warning accurately. Submit a different fictional value. Filter with `tcp.port == 8443`; use **Decode As… → TLS** if needed. Show the handshake and encrypted records, not a claim that every packet is invisible.

Explain that TLS negotiates shared keys, authenticates the server when the certificate is trusted and validated, and protects application data with authenticated encryption. TLS 1.3 is required by the server; it does not silently downgrade.

### 4:30–6:00 — Limits

Explain that HTTPS does not hide all metadata, fix insecure endpoint code, protect a compromised browser, or eliminate all man-in-the-middle risk. A self-signed certificate can encrypt a connection after a local exception while still failing normal browser trust validation.

### 6:00–7:00 — Outcomes

Connect the implementation to solution design, modern tools, ethical localhost-only testing, networking/security concepts, quality education, and resilient infrastructure. Do not claim energy savings or measured performance.

## Shutdown

Stop capture, stop Node with `Ctrl+C`, and handle any `.pcapng` file as sensitive demo material because the HTTP stream contains the fictional values.
