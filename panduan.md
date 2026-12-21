cd C:\Server\node_app\magic-portfolio

$env:ADMIN_NAME="Administrator Jumpa Virtual"
$env:ADMIN_EMAIL="admin@jumpavirtual.my.id"
$env:ADMIN_PASSWORD="@jumpaVirtual123"

node scripts/create-admin.mjs

Remove-Item Env:ADMIN_NAME
Remove-Item Env:ADMIN_EMAIL
Remove-Item Env:ADMIN_PASSWORD