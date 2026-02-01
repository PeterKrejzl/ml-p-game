#!/bin/bash

# Quick HTTPS Setup Script for EC2
# Run this script on your EC2 instance (Ubuntu/Debian)

set -e

echo "🚀 Setting up HTTPS for Finger Shooter Game..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}Please run as root (use sudo)${NC}"
    exit 1
fi

# Update system
echo -e "${GREEN}📦 Updating package list...${NC}"
apt update

# Install nginx
echo -e "${GREEN}📦 Installing nginx...${NC}"
apt install nginx -y

# Install certbot
echo -e "${GREEN}📦 Installing certbot...${NC}"
apt install certbot python3-certbot-nginx -y

# Create directory for game files
echo -e "${GREEN}📁 Creating game directory...${NC}"
mkdir -p /var/www/finger-shooter

# Get domain name or IP
read -p "Enter your domain name (or press Enter to use IP address): " DOMAIN

if [ -z "$DOMAIN" ]; then
    DOMAIN=$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || hostname -I | awk '{print $1}')
    echo -e "${YELLOW}Using IP address: $DOMAIN${NC}"
    USE_IP=true
else
    USE_IP=false
fi

# Create nginx configuration
echo -e "${GREEN}⚙️  Creating nginx configuration...${NC}"
cat > /etc/nginx/sites-available/finger-shooter <<EOF
server {
    listen 80;
    server_name $DOMAIN;
    
    root /var/www/finger-shooter;
    index index.html;
    
    location / {
        try_files \$uri \$uri/ =404;
    }
    
    # Enable gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
}
EOF

# Enable site
ln -sf /etc/nginx/sites-available/finger-shooter /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test nginx config
echo -e "${GREEN}🧪 Testing nginx configuration...${NC}"
nginx -t

# Reload nginx
systemctl reload nginx
systemctl enable nginx

echo -e "${GREEN}✅ Nginx is configured and running${NC}"

# SSL Certificate setup
if [ "$USE_IP" = true ]; then
    echo -e "${YELLOW}⚠️  Using IP address - will create self-signed certificate${NC}"
    echo -e "${YELLOW}   Browsers will show a security warning, but camera will work${NC}"
    
    # Generate self-signed certificate
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/ssl/private/nginx-selfsigned.key \
        -out /etc/ssl/certs/nginx-selfsigned.crt \
        -subj "/C=US/ST=State/L=City/O=Organization/CN=$DOMAIN"
    
    # Update nginx config for HTTPS
    cat > /etc/nginx/sites-available/finger-shooter <<EOF
server {
    listen 443 ssl http2;
    server_name $DOMAIN;
    
    ssl_certificate /etc/ssl/certs/nginx-selfsigned.crt;
    ssl_certificate_key /etc/ssl/private/nginx-selfsigned.key;
    
    root /var/www/finger-shooter;
    index index.html;
    
    location / {
        try_files \$uri \$uri/ =404;
    }
    
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json;
}

server {
    listen 80;
    server_name $DOMAIN;
    return 301 https://\$server_name\$request_uri;
}
EOF
    
    nginx -t && systemctl reload nginx
    
    echo -e "${GREEN}✅ Self-signed certificate created${NC}"
    echo -e "${YELLOW}⚠️  Access your game at: https://$DOMAIN${NC}"
    echo -e "${YELLOW}   You'll need to accept the security warning in your browser${NC}"
    
else
    echo -e "${GREEN}🔒 Setting up Let's Encrypt SSL certificate...${NC}"
    echo -e "${YELLOW}Make sure your domain points to this server's IP address${NC}"
    read -p "Press Enter to continue with SSL setup..."
    
    certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN || {
        echo -e "${RED}❌ SSL certificate setup failed${NC}"
        echo -e "${YELLOW}Make sure:${NC}"
        echo -e "  1. Domain DNS A record points to this server"
        echo -e "  2. Ports 80 and 443 are open in security group"
        echo -e "  3. Domain is accessible from the internet"
        exit 1
    }
    
    echo -e "${GREEN}✅ SSL certificate installed successfully${NC}"
    echo -e "${GREEN}🌐 Your game is now available at: https://$DOMAIN${NC}"
fi

# Set permissions
chown -R www-data:www-data /var/www/finger-shooter
chmod -R 755 /var/www/finger-shooter

echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""
echo "Next steps:"
echo "1. Copy your game files to: /var/www/finger-shooter/"
echo "2. Set proper permissions: sudo chown -R www-data:www-data /var/www/finger-shooter"
echo "3. Access your game at: https://$DOMAIN"
echo ""
echo "To copy files from your local machine:"
echo "  scp -r /path/to/ml-prague-2026-game/* ec2-user@$DOMAIN:/var/www/finger-shooter/"
echo ""
