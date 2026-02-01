# Setting Up HTTPS on EC2 with Nginx

This guide will help you set up HTTPS for your Finger Shooter game on EC2, enabling camera access via `getUserMedia`.

## Prerequisites

- EC2 instance running (Ubuntu/Debian recommended)
- Domain name pointing to your EC2 instance (or use EC2 public IP)
- SSH access to your EC2 instance
- Ports 80 and 443 open in your EC2 security group

## Step 1: Install Nginx

```bash
# Update package list
sudo apt update

# Install nginx
sudo apt install nginx -y

# Start and enable nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# Verify nginx is running
sudo systemctl status nginx
```

## Step 2: Install Certbot (Let's Encrypt)

```bash
# Install certbot and nginx plugin
sudo apt install certbot python3-certbot-nginx -y
```

## Step 3: Configure Your Domain

### Option A: Using a Domain Name (Recommended)

1. Point your domain's A record to your EC2 instance's public IP
2. Wait for DNS propagation (can take a few minutes to hours)

### Option B: Using EC2 Public IP

If you don't have a domain, you can use the EC2 public IP, but you'll need to:
- Use a self-signed certificate (browsers will show a warning)
- Or use a service like DuckDNS for a free subdomain

## Step 4: Deploy Your Game Files

```bash
# Create directory for your game
sudo mkdir -p /var/www/finger-shooter

# Copy your game files to the server
# Option 1: Using SCP from your local machine
scp -r /path/to/ml-prague-2026-game/* ec2-user@your-ec2-ip:/var/www/finger-shooter/

# Option 2: Clone from git (if you have a repo)
cd /var/www/finger-shooter
git clone <your-repo-url> .

# Set proper permissions
sudo chown -R www-data:www-data /var/www/finger-shooter
sudo chmod -R 755 /var/www/finger-shooter
```

## Step 5: Configure Nginx

Create or edit the nginx configuration file:

```bash
sudo nano /etc/nginx/sites-available/finger-shooter
```

Add the following configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;  # Replace with your domain or IP
    
    # Redirect HTTP to HTTPS (will be enabled after SSL setup)
    # Uncomment after Step 6:
    # return 301 https://$server_name$request_uri;
    
    # Temporary: serve files over HTTP (comment out after HTTPS is set up)
    root /var/www/finger-shooter;
    index index.html;
    
    location / {
        try_files $uri $uri/ =404;
    }
    
    # Enable gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
}
```

Enable the site:

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/finger-shooter /etc/nginx/sites-enabled/

# Remove default site (optional)
sudo rm /etc/nginx/sites-enabled/default

# Test nginx configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

## Step 6: Obtain SSL Certificate

### Using Let's Encrypt (Free, Recommended)

```bash
# Obtain certificate (replace with your domain)
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Follow the prompts:
# - Enter your email address
# - Agree to terms of service
# - Choose whether to redirect HTTP to HTTPS (recommended: Yes)
```

Certbot will automatically:
- Obtain the SSL certificate
- Configure nginx to use HTTPS
- Set up automatic renewal

### Using Self-Signed Certificate (For Testing/IP Only)

```bash
# Generate self-signed certificate
sudo openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout /etc/ssl/private/nginx-selfsigned.key \
    -out /etc/ssl/certs/nginx-selfsigned.crt

# Update nginx config to use self-signed cert
sudo nano /etc/nginx/sites-available/finger-shooter
```

Update the server block:

```nginx
server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;
    
    ssl_certificate /etc/ssl/certs/nginx-selfsigned.crt;
    ssl_certificate_key /etc/ssl/private/nginx-selfsigned.key;
    
    root /var/www/finger-shooter;
    index index.html;
    
    location / {
        try_files $uri $uri/ =404;
    }
}

server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}
```

## Step 7: Configure Security Group

Ensure your EC2 security group allows:
- **Inbound Port 80** (HTTP) - from anywhere (0.0.0.0/0)
- **Inbound Port 443** (HTTPS) - from anywhere (0.0.0.0/0)
- **Outbound** - All traffic (for Let's Encrypt validation)

## Step 8: Set Up Auto-Renewal (Let's Encrypt)

Let's Encrypt certificates expire every 90 days. Certbot sets up auto-renewal, but verify:

```bash
# Test renewal process
sudo certbot renew --dry-run

# Check renewal timer
sudo systemctl status certbot.timer
```

## Step 9: Verify HTTPS Setup

1. Visit `https://your-domain.com` in your browser
2. Check that the padlock icon appears in the address bar
3. Test camera access - it should now work!

## Troubleshooting

### Nginx won't start
```bash
# Check nginx error logs
sudo tail -f /var/log/nginx/error.log

# Test configuration
sudo nginx -t
```

### Certificate not working
```bash
# Check certbot logs
sudo certbot certificates
sudo tail -f /var/log/letsencrypt/letsencrypt.log
```

### Permission issues
```bash
# Fix file permissions
sudo chown -R www-data:www-data /var/www/finger-shooter
sudo chmod -R 755 /var/www/finger-shooter
```

### Firewall blocking ports
```bash
# If using UFW firewall
sudo ufw allow 'Nginx Full'
sudo ufw status
```

## Alternative: Using AWS Application Load Balancer

If you prefer AWS-managed SSL:

1. Create an Application Load Balancer in EC2
2. Configure SSL certificate in AWS Certificate Manager (ACM)
3. Point your domain to the load balancer
4. Configure target group to point to your EC2 instance
5. Update security groups accordingly

## Quick Reference Commands

```bash
# Restart nginx
sudo systemctl restart nginx

# Reload nginx (without downtime)
sudo systemctl reload nginx

# Check nginx status
sudo systemctl status nginx

# View nginx access logs
sudo tail -f /var/log/nginx/access.log

# View nginx error logs
sudo tail -f /var/log/nginx/error.log

# Test nginx configuration
sudo nginx -t

# Renew SSL certificate manually
sudo certbot renew
```

## Next Steps

After HTTPS is set up:
1. Your game will be accessible at `https://your-domain.com`
2. Camera access (`getUserMedia`) will work properly
3. Users can play with hand tracking enabled
