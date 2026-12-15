# MongoDB backups (vps1)

Nightly `mongodump` of `tptappdb` → `/var/backups/tpt-mongo/` (mode 700), kept 14 days.

## Install (one-time, on vps1)
```bash
cd /var/www/thepowertrainer.cloud/tpt_prod
chmod 750 ops/backup/mongo-backup.sh
cp ops/backup/tpt-mongo-backup.{service,timer} /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now tpt-mongo-backup.timer
systemctl start tpt-mongo-backup.service && journalctl -u tpt-mongo-backup -n 5   # first run
```

## Restore (into the running container)
```bash
docker exec -i mongodb sh -c 'mongorestore --authenticationDatabase admin \
  -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" \
  --archive --gzip --drop' < /var/backups/tpt-mongo/tptappdb-<timestamp>.archive.gz
```
`--drop` replaces existing collections. Test restores against a scratch container first.

## Off-site
Local copies do not survive loss of the VPS. Keep Hostinger's weekly VPS backups on,
and add an off-site sync (e.g. `rclone` to S3/R2/B2) of this folder.
