# Linux v2rayA bypass

This optional integration adds a switch under **Option Setting → Core: basic settings** on a same-origin WebUI. It applies immediately to new connections owned by the server's `v2rayn` account, including the proxy core, node tests and subscription updates. Other accounts continue using their configured routes.

The helper sets bit `0x80` on outgoing packets before v2rayA's TCP and DNS redirect chains. Check that those chains exempt packets marked with this bit on the target host (`meta mark & 0x00000080 == 0x00000080 return` in nftables, or `-m mark --mark 0x80/0x80 -j RETURN` in iptables/ip6tables). The switch reports the live firewall rule. Its enabled preference survives service and system restarts.

## Choose a firewall backend

| Host environment | Backend files | Notes |
| --- | --- | --- |
| Linux ≥ 5.10 with `nftables` ≥ 0.9.9 (e.g. Ubuntu 22.04/24.04, Debian 12+) | `egress.py` + `v2rayn-egress.service` | Manages `table inet v2rayn_egress` with table comment verification under `DynamicUser=yes` and `CAP_NET_ADMIN`. |
| Older kernels or hosts without `nft` ≥ 0.9.9 (e.g. Ubuntu 20.04 / Linux 5.4 using `iptables`/`ip6tables`) | `egress-iptables.py` + `v2rayn-egress-iptables.service` | Manages the `V2RAYN_EGRESS` chain in the `mangle` table for both IPv4 (`iptables`) and IPv6 (`ip6tables`). Uses `CAP_NET_ADMIN` + `CAP_NET_RAW` and `ReadWritePaths=/run/xtables.lock`. |

Both variants require Linux with systemd, Python 3, an Nginx worker running as `www-data`, a `v2rayn` system user, and `v2rayN.WebAPI` listening at `127.0.0.1:5080`.

## Install the helper service

Run the commands for your backend from the repository root as `root`.

### Option A: `nftables` backend (recommended on modern hosts)

```sh
install -D -m 0644 deploy/linux-egress/egress.py /usr/local/libexec/v2rayn-egress.py
install -m 0644 deploy/linux-egress/v2rayn-egress.socket deploy/linux-egress/v2rayn-egress.service /etc/systemd/system/
install -D -m 0644 deploy/linux-egress/nginx.conf /etc/nginx/snippets/v2rayn-egress.conf
systemctl daemon-reload
systemctl enable --now v2rayn-egress.socket v2rayn-egress.service
```

### Option B: `iptables` / `ip6tables` backend (Ubuntu 20.04 / Linux 5.4)

```sh
install -D -m 0644 deploy/linux-egress/egress-iptables.py /usr/local/libexec/v2rayn-egress.py
install -m 0644 deploy/linux-egress/v2rayn-egress.socket /etc/systemd/system/v2rayn-egress.socket
install -m 0644 deploy/linux-egress/v2rayn-egress-iptables.service /etc/systemd/system/v2rayn-egress.service
install -D -m 0644 deploy/linux-egress/nginx.conf /etc/nginx/snippets/v2rayn-egress.conf
systemctl daemon-reload
systemctl enable --now v2rayn-egress.socket v2rayn-egress.service
```

## Configure Nginx

Add this directive **inside the WebUI's Nginx `server` block** (before `location /api/`):

```nginx
include /etc/nginx/snippets/v2rayn-egress.conf;
```

Then validate and reload Nginx according to how your WebUI Nginx instance is managed:

- **System Nginx (`/etc/nginx/conf.d/*.conf` or `/etc/nginx/sites-enabled/*`)**:

  ```sh
  nginx -t && systemctl reload nginx
  ```

- **Dedicated `v2rayn-webui.service` (`/etc/nginx/v2rayn-webui.conf`)**:

  ```sh
  /usr/sbin/nginx -t -q -c /etc/nginx/v2rayn-webui.conf && systemctl reload v2rayn-webui.service
  ```

Build and deploy the WebUI static files as usual.

## Security model

The Unix socket (`/run/v2rayn-egress.sock`, mode `0600`, owner `www-data`) accepts connections only from the Nginx worker. Every `GET` and `PUT` validates the bearer session against the local WebAPI (`/api/operations`) and rejects cross-origin requests. Its only write endpoint accepts a boolean `enabled` and manages only the reserved `inet v2rayn_egress` table (`nftables`) or `V2RAYN_EGRESS` mangle chain (`iptables`/`ip6tables`). The WebAPI and proxy core keep their existing privileges.

## Verify and troubleshoot

1. Confirm the services and Nginx route are active (adjust port if your WebUI does not listen on `5081`):

   ```sh
   systemctl is-active v2rayn-egress.socket v2rayn-egress.service
   curl -i http://127.0.0.1:5081/api/host/v2raya-bypass
   ```

   An unauthenticated request should return **`401 Unauthorized`** with `{"success": false}`:
   - `404` means the Nginx `include /etc/nginx/snippets/v2rayn-egress.conf;` directive is missing or Nginx was not reloaded (the WebUI intentionally hides the switch on `404`).
   - `502` means Nginx could not connect to `/run/v2rayn-egress.sock` (check `v2rayn-egress.socket` status and that the Nginx worker runs as `www-data`).

2. Open **Option Setting → Core: basic settings** on a same-origin WebUI and enable the switch. Start a real connection test and inspect the live rule counter:

   - `nftables` backend: `nft list table inet v2rayn_egress`
   - `iptables` backend: `iptables -t mangle -vL V2RAYN_EGRESS` and `ip6tables -t mangle -vL V2RAYN_EGRESS`

3. Disable the switch to remove the table/chain and the saved preference (`/var/lib/v2rayn-egress/enabled`). An existing table or chain with unexpected contents returns `409 Conflict` and is left intact.

4. Run the kernel regression test in an isolated network namespace on a host with a `v2rayn` user:

   ```sh
   # nftables backend
   unshare --net python3 -B Tests/linux_egress.py

   # iptables / ip6tables backend
   unshare --net python3 -B Tests/linux_egress_iptables.py
   ```

## Remove

Before uninstalling, disable the switch in the WebUI and verify the `v2rayn_egress` table or `V2RAYN_EGRESS` chain is gone. Remove the `include /etc/nginx/snippets/v2rayn-egress.conf;` line and reload Nginx (or `v2rayn-webui.service`), then disable the units:

```sh
systemctl disable --now v2rayn-egress.socket v2rayn-egress.service
rm -f /etc/systemd/system/v2rayn-egress.socket /etc/systemd/system/v2rayn-egress.service \
      /etc/nginx/snippets/v2rayn-egress.conf /usr/local/libexec/v2rayn-egress.py
systemctl daemon-reload
```

The integration can be installed or removed independently of the WebUI's static files.
