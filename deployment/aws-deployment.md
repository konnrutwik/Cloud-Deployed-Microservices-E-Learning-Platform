# Deploying to AWS EC2 (Free-Tier Friendly)

This guide deploys the entire platform (MySQL, all four microservices, and the
React frontend) as Docker containers on a single AWS EC2 instance using
`docker compose`. No paid AWS services (RDS, ECS, ALB, etc.) are required.

---

## 1. Create an EC2 instance

1. Sign in to the AWS Console → **EC2** → **Launch instance**.
2. Choose **Ubuntu Server 22.04 LTS** (free-tier eligible).
3. Instance type: **t2.micro** (free tier) or **t3.small** if you want more
   headroom for four JVMs + MySQL running at once.
4. Create or select a key pair (`.pem` file) — you'll need it to SSH in.
5. Under **Network settings**, allow SSH (port 22) from your IP.
6. Launch the instance and note its **public IPv4 address**.

## 2. Install Docker

SSH into the instance:

```bash
ssh -i your-key.pem ubuntu@<EC2_PUBLIC_IP>
```

Install Docker and the Compose plugin:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Run docker without sudo (log out/in after this)
sudo usermod -aG docker $USER
```

## 3. Install Git

```bash
sudo apt-get install -y git
```

## 4. Clone the repository

```bash
git clone <your-repository-url>.git
cd e-learning-microservices-platform
```

(If you're not using Git, you can instead `scp` the extracted project folder
to the instance.)

## 5. Configure the `.env` file

```bash
cp .env.example .env
nano .env
```

Set at minimum:
- `MYSQL_ROOT_PASSWORD` — a strong password
- `JWT_SECRET` — a long random string
- `VITE_API_BASE_URL` — `http://<EC2_PUBLIC_IP>:8080/api`

Leave `MAIL_ENABLED=false` unless you have real SMTP credentials.

## 6. Run Docker Compose

```bash
docker compose up --build -d
```

This builds and starts MySQL, the four Spring Boot services, and the React
frontend (served via Nginx). The first build can take several minutes
because Maven downloads dependencies for each service.

Check everything is healthy:

```bash
docker compose ps
docker compose logs -f api-gateway
```

## 7. Configure the EC2 Security Group

In the AWS Console, edit the instance's Security Group inbound rules to allow:

| Type       | Port | Source            | Purpose                  |
|------------|------|--------------------|---------------------------|
| SSH        | 22   | Your IP only       | Admin access              |
| Custom TCP | 3000 | 0.0.0.0/0          | Frontend (React app)      |
| Custom TCP | 8080 | 0.0.0.0/0          | API Gateway               |

(Ports 8081–8083 and 3306 do not need to be publicly exposed — the gateway
and frontend are the only entry points a browser needs.)

## 8. Access the frontend

```
http://<EC2_PUBLIC_IP>:3000
```

## 9. Access the backend APIs

All API calls go through the gateway:

```
http://<EC2_PUBLIC_IP>:8080/api/...
```

## 10. Access Swagger

Each service publishes its own OpenAPI docs, reachable directly (bypassing
the gateway) if you temporarily open the corresponding port, or via the
gateway's `/docs/*` passthrough routes:

```
http://<EC2_PUBLIC_IP>:8080/docs/auth/swagger-ui.html
http://<EC2_PUBLIC_IP>:8080/docs/course/swagger-ui.html
```

---

## Updating the deployment

```bash
git pull
docker compose up --build -d
```

## Stopping everything

```bash
docker compose down
```

Add `-v` to also remove the MySQL data volume (irreversible):

```bash
docker compose down -v
```
