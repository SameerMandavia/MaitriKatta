# Putting the site online

Everything runs on one Linux server with Docker: the website, the API, the database and a daily backup. HTTPS
certificates come by themselves.

## What you need

- A server with 2 GB of memory or more, with [Docker](https://docs.docker.com/engine/install/) on it.
- A domain name whose A record points to that server.
- A firewall that lets in only ports 80 and 443, and your own SSH port. The database and the API have no open port.

## First start

```
git clone <this repository> maitri-katta
cd maitri-katta
cp .env.example .env
chmod 600 .env          # it holds your passwords
nano .env               # fill it in
docker compose up -d --build --wait
```

Then:

1. Open `https://your-domain/admin` and log in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. In Settings, open **Staff** and choose **Add a second step**. Add a second owner too: if you lose your phone or
   password, that person can let you in again. Give everybody else the role that fits: manager, kitchen or delivery.
3. Remove `ADMIN_PASSWORD` from `.env` and run `docker compose up -d` again.
4. Fill in what the Overview lists under "Before you open". Read the policies too: they are examples, not legal advice.
5. Place an order yourself, and take it all the way to delivered.

## Updates

```
git pull
docker compose exec backup bash /deploy/backup.sh now
docker compose up -d --build --wait
```

The site is away for about as long as the API takes to start. Orders are not lost: customers see that the restaurant
cannot be reached, and can try again.

## Backups

Each day the `backup` service saves the database to `backups/<day>.sql.gz` and copies uploaded photos to
`backups/uploads`. It keeps 14 days. `docker compose ps` shows it as unhealthy when there is no recent copy, and the owner sees
the last copies in the dashboard, under Settings, **Backups**.

**These copies are on the same server, so they are lost together with it.** Copy the folder to another place every day,
for example with [restic](https://restic.net) or rclone to a storage service. It holds names, phone numbers and
addresses, so that place must be private and encrypted.

To put a day back (days are in UTC):

```
docker compose stop api
docker compose run --rm restore 2027-01-31
docker compose up -d --wait
```

What was there before is saved to `backups/before-restore-….sql.gz`. Delete that file when you no longer need it. Try
this once before you open, so that you know it works.

## Knowing when something breaks

- Let a free service such as UptimeRobot open `https://your-domain/healthz` every few minutes and message you when it
  does not answer 200. It also notices when only the database is down.
- Errors on the website and the server are listed in the dashboard, under Settings, **Problems**. An owner who turned
  on alerts under Orders is told about new ones on that device.
- `docker compose logs --since 1h api` shows what the server says. The logs hold no passwords, full phone numbers or
  addresses.

## If nobody can log in any more

Somebody who lost the phone uses one of the recovery codes, or asks another owner to remove the second step. When there
is no other owner, somebody with access to the server can remove it:

```
docker compose exec db sh -c 'mysql -u maitri -p"$MYSQL_PASSWORD" maitri_katta -e "DELETE t FROM two_step t JOIN users u ON u.id = t.user_id WHERE u.email = \"owner@example.com\""'
```
