# NIYAM store preview

Use Node 24. Dependencies are installed here. On a fresh checkout run npm ci. Run node server.mjs from this directory and open http://127.0.0.1:5192. The server builds React at startup. Restart after source changes. Run node test.mjs for isolated API checks.

SQLite uses store.db. Back up that file and public/uploads. Guest favourites and cart use browser storage. NIYAM10 discounts the subtotal by 10%. Shipping is ₹99 below ₹2,000 before discount. All prices and measurements are examples.

## Administration

Set ADMIN_EMAIL to a new lowercase email and ADMIN_PASSWORD to a unique password of at least 14 characters in the environment. Run node server.mjs --create-admin once. Remove ADMIN_PASSWORD and retain ADMIN_EMAIL when starting the server. Log in at /account and visit /admin. Use comma-separated sizes without spaces. Upload PNG, JPEG or WebP under 3 MB.

For password resets set SMTP_URL, FROM and ORIGIN (full site origin without trailing slash). Newsletter signups are stored only. No email campaigns are sent.

## Before launch

Review generated artwork against the original logo and replace mockups with approved production files. Confirm policies, prices, measurements, inventory and fulfilment. Demo orders never deduct stock. Implement Razorpay order creation, signature verification, webhook reconciliation and stock reservations before enabling purchases. Configure HTTPS, email, backups, abuse protection and production monitoring. Test on physical mobile devices. Do not collect real shipping details in demo mode.

The built-in image generator created public/sheet.png and public/back.png using the two prompts in prompts.txt.
