# 🍬 La Casa de los Dulces — Script de configuración
# Ejecutar UNA VEZ para crear la base de datos

Write-Host ""
Write-Host "🍬 =============================="
Write-Host "   Setup: La Casa de los Dulces"
Write-Host "🍬 =============================="
Write-Host ""

# Verificar si PostgreSQL está instalado
$psqlPath = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psqlPath) {
  Write-Host "❌ PostgreSQL (psql) no encontrado en el PATH."
  Write-Host "   Descárgalo desde: https://www.postgresql.org/download/"
  Write-Host ""
  exit 1
}

Write-Host "✅ PostgreSQL encontrado: $($psqlPath.Source)"
Write-Host ""

# Leer .env
if (-not (Test-Path "backend\.env")) {
  Copy-Item "backend\.env.example" "backend\.env"
  Write-Host "📄 Archivo .env creado desde .env.example"
  Write-Host "   ⚠️  Edita backend\.env con tus datos de PostgreSQL antes de continuar"
  Write-Host ""
  exit 0
}

# Crear la base de datos y tablas
Write-Host "📊 Creando base de datos..."
$DB_NAME = "dulceria"

# Crear BD si no existe
& psql -U postgres -c "CREATE DATABASE $DB_NAME;" 2>$null
Write-Host "✅ Base de datos '$DB_NAME' lista"

# Ejecutar schema
Write-Host "📋 Creando tablas..."
& psql -U postgres -d $DB_NAME -f "backend\src\db\schema.sql"
Write-Host "✅ Tablas creadas"
Write-Host ""
Write-Host "🚀 ¡Listo! Ahora puedes ejecutar:"
Write-Host "   Terminal 1: cd backend && npm run dev"
Write-Host "   Terminal 2: npm run dev"
