#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const envExample = `# Google Ads API Configuration
# Get these from Google Ads API Center: https://ads.google.com/aw/apicenter
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_DEVELOPER_TOKEN=your_developer_token_here
GOOGLE_REFRESH_TOKEN=your_refresh_token_here
GOOGLE_CUSTOMER_ID=your_customer_id_here
GOOGLE_LOGIN_CUSTOMER_ID=your_login_customer_id_here

# Database (Postgres)
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=ads_orchestrator

# OpenAI Configuration (if needed)
OPENAI_API_KEY=your_openai_api_key_here`;

const envPath = path.join(__dirname, '.env');
const envExamplePath = path.join(__dirname, '.env.example');

// Create .env.example
fs.writeFileSync(envExamplePath, envExample);
console.log('✅ Created .env.example file');

// Check if .env exists
if (!fs.existsSync(envPath)) {
  fs.writeFileSync(envPath, envExample);
  console.log('✅ Created .env file with template values');
  console.log(
    '⚠️  Please update .env with your actual Google Ads API credentials',
  );
} else {
  console.log('ℹ️  .env file already exists');
}

console.log('\n📋 Next steps:');
console.log(
  '1. Get your Google Ads API credentials from: https://ads.google.com/aw/apicenter',
);
console.log('2. Update the .env file with your actual credentials');
console.log('3. (Optional) Start Postgres via docker-compose up -d');
console.log('4. Restart your application');
