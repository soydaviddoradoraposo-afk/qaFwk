# QA Framework - Comprehensive Testing Platform

A unified, dockerized QA framework with ML auto-healing, performance testing, accessibility testing, and visual dashboard. Works seamlessly with React, Vue, or plain HTML applications.

## 🚀 Quick Start

### One-Command Installation

```powershell
# Windows
.\install.ps1

# Linux/Mac
bash install.sh
```

### One-Command Start

```powershell
# Start all services
make start

# Or using management script
.\scripts\manage.ps1 start
```

### Access Dashboard

Open: **http://localhost:3000**

## 📋 Features

- ⚛️ **Unified Testing**: Write tests once, works with React, Vue, or HTML
- 🤖 **ML Auto-Healing**: Automatically fixes 15+ error types
- 📊 **Visual Dashboard**: Real-time monitoring and test execution
- ⚡ **Performance Testing**: K6, Artillery, and combined testing
- ♿ **Accessibility**: Integrated WCAG compliance checking
- 🐳 **Dockerized**: One command to start everything
- 🎨 **Advanced Features**: Network mocking, visual regression, API testing

## 🛠️ Makefile Commands

```bash
make help          # Show all commands
make install       # Install all dependencies
make setup         # Setup project
make start         # Start all Docker services
make stop          # Stop all services
make restart       # Restart services
make test          # Run tests
make logs          # View logs
make status        # Check service status
make clean         # Clean generated files
```

## 📁 Project Structure

```
C:\tests\IA\
├── src/              # Source code
│   ├── config/       # Configuration
│   ├── dashboard/    # Dashboard app
│   ├── ml/           # ML auto-healing
│   ├── scripts/      # Utility scripts
│   └── tests/        # Test files
├── docker/           # Docker files
├── reports/          # Generated reports
└── data/             # Data files
```

## 🎯 Usage

### Run Tests from Terminal

```bash
make test                    # All tests
make test-accessibility      # Accessibility only
make test-performance        # Performance only
make test-ui                 # UI mode
```

### Run Tests from Dashboard

1. Open http://localhost:3000
2. Click "Run All Tests" or other test buttons
3. View real-time output and results

### Management Script

```powershell
# Interactive menu
.\scripts\manage.ps1

# Or direct commands
.\scripts\manage.ps1 start
.\scripts\manage.ps1 test
.\scripts\manage.ps1 status
.\scripts\manage.ps1 logs
```

## 📚 Documentation

- [Complete Testing Guide](./docs/GUIDE.md) - Comprehensive testing documentation
- [Installation Guide](./INSTALLATION.md) - Setup instructions
- [Test README](./src/tests/README.md) - Test structure and examples

## 🔧 Configuration

### Environment Variables

Create `.env` file:

```env
PORT=3000
BASE_URL=http://localhost:3000
DB_PATH=./data/test-results.db
```

### Docker Services

- **dashboard**: Web dashboard (port 3000)
- **playwright**: Test runner service
- **ml-service**: ML auto-healing (port 3001)
- **k6**: Performance testing (on demand)
- **artillery**: Performance testing (on demand)

## 🧪 Writing Tests

### Unified Test (Works with React, Vue, or HTML)

```typescript
import { test, expect } from './base/base-test-extended';

test('my test', async ({ actions, app, heal }) => {
  await actions.goto('/');
  await app.waitForFrameworkReady();
  
  await heal.retry(async () => {
    await actions.click('Button', { waitForState: true });
  });
  
  await actions.waitForText('Success');
});
```

**Test Files:**
- `src/tests/basic.spec.ts` - Basic functionality
- `src/tests/forms.spec.ts` - Form testing  
- `src/tests/navigation.spec.ts` - Navigation testing

See [Complete Testing Guide](./docs/GUIDE.md) for detailed documentation.

## 📊 Monitoring

### Dashboard Features

- Real-time test execution
- Test results visualization
- Performance metrics
- Auto-healing statistics
- Test execution history
- Launch tests from UI

### Terminal Monitoring

```bash
make logs              # All logs
make logs-dashboard    # Dashboard logs
make logs-tests        # Test logs
make logs-ml           # ML service logs
make status            # Service status
```

## 🔄 Maintenance

### Clean Generated Files

```bash
make clean         # Clean reports
make clean-all     # Clean everything including node_modules
```

### Update Dependencies

```bash
npm install
make docker-build
make restart
```

## 🆘 Troubleshooting

### Services Not Starting

```bash
make status        # Check service status
make logs          # View logs
make docker-build  # Rebuild images
```

### Tests Not Running

```bash
# Check Playwright installation
npx playwright install --with-deps

# Check Docker
docker-compose ps
```

### Dashboard Not Accessible

```bash
# Check if dashboard is running
curl http://localhost:3000/api/health

# Check logs
make logs-dashboard
```

## 📝 License

MIT

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

---

**Location**: `C:\tests\IA\`  
**Dashboard**: http://localhost:3000  
**Documentation**: See `docs/` directory
