# Linux v2rayA bypass

This optional integration adds a switch under **Option Setting → Core: basic settings** on a same-origin WebUI. It applies immediately to new connections owned by the server's `v2rayn` account, including the proxy core, node tests and subscription updates. Other accounts continue using their configured routes.

The helper sets bit `0x80` on outgoing packets before v2rayA's TCP and DNS redirect chains. Check that those chains exempt packets marked with this bit on the target host. The switch reports the live nftables rule. Its enabled preference survives service and system restarts.

## Install on the local Nginx site

This configuration uses Linux with systemd, nftables, Python 3, an Nginx worker running as `www-data`, and v2rayN.WebAPI at `127.0.0.1:5080`. Run these commands from the repository as root.

```sh
install -D -m 0644 deploy/linux-egress/egress.py /usr/local/libexec/v2rayn-egress.py
install -m 0644 deploy/linux-egress/v2rayn-egress.socket deploy/linux-egress/v2rayn-egress.service /etc/systemd/system/
install -D -m 0644 deploy/linux-egress/nginx.conf /etc/nginx/snippets/v2rayn-egress.conf
systemctl daemon-reload
systemctl enable --now v2rayn-egress.socket v2rayn-egress.service
```

Add this directive **inside the WebUI's Nginx server block** and run `nginx -t && systemctl reload nginx`. Build and deploy the WebUI as usual.

```nginx
include /etc/nginx/snippets/v2rayn-egress.conf;
```

The socket accepts connections from the Nginx worker. Every GET and PUT validates the bearer session against the local WebAPI. The helper runs as a dedicated systemd user with `CAP_NET_ADMIN`. Its only write endpoint accepts a boolean `enabled` and manages the `inet v2rayn_egress` table. The WebAPI and proxy core keep their existing privileges.

## Verify and remove

Open Settings and enable the switch. Start a real connection test and inspect the rule's packet counter with `nft list table inet v2rayn_egress`. Disable the switch to remove the table and the saved preference. An existing table with unexpected contents produces a conflict and is left intact.

Before uninstalling, disable the switch and verify the table is gone. Remove the Nginx include and reload Nginx, then run `systemctl disable --now v2rayn-egress.socket v2rayn-egress.service`. The integration can also be removed independently of the WebUI's static files.

Run the kernel regression test on a host with a `v2rayn` user and permission to start a network namespace.

```sh
unshare --net python3 -B Tests/linux_egress.py
```
