# Order Execution Frontend

A beautiful, modern web interface to interact with the Order Execution Engine.

## Features

- **🎨 Modern UI**: Sleek dark mode with glassmorphism and smooth animations
- **⚡ Real-time Updates**: WebSocket integration for live order status tracking
- **📊 Visual Timeline**: Track order lifecycle from PENDING to CONFIRMED
- **💱 Smart Routing Display**: See which DEX (Raydium/Meteora) provides the best price
- **📝 Order History**: Local storage of recent orders with status tracking
- **🔔 Toast Notifications**: Non-intrusive status updates
- **📱 Responsive Design**: Works beautifully on desktop, tablet, and mobile

## Quick Start

### 1. Make sure the backend is running

```bash
# From the project root
npm run dev
```

The backend should be running on `http://localhost:3000`

### 2. Open the frontend

Simply navigate to:
```
http://localhost:3000
```

The static files are automatically served by Fastify!

## Usage

### Submit an Order

1. Select your **From Token** and **To Token**
2. Enter the **Amount** you want to trade
3. Choose **BUY** or **SELL** side
4. Click **Execute Order**

### Watch Real-time Status

Once submitted, you'll see:
- ✅ **Order Status Timeline** - Visual progress through execution stages
- 📊 **Routing Details** - Which DEX was selected and the quote details
- 🔗 **Execution Details** - Transaction hash and executed price
- ⚠️ **Error Messages** - Clear error display if something goes wrong

### Order History

- View your last 10 orders in the history section
- Status badges show CONFIRMED, FAILED, or PENDING
- Clear history with one click

## Status Flow

```
PENDING → ROUTING → ROUTING_COMPLETE → BUILDING → SUBMITTED → CONFIRMED
```

At each stage, the WebSocket sends updates that are visualized in the timeline.

## Features in Detail

### Real-time WebSocket Connection
- Connects automatically when you submit an order
- Receives status updates in real-time
- Auto-reconnects on connection loss
- Clean disconnect on page close

### Smart DEX Routing Display
After the routing phase completes, you'll see:
- **DEX Name**: Raydium or Meteora
- **Price**: The quoted price
- **Fee**: Trading fee percentage

### Local Storage
- Order history persisted in browser localStorage
- Survives page refreshes
- Privacy-focused (all data stays local)

### Toast Notifications
Non-blocking notifications for:
- ✓ Order submitted successfully
- ✓ Order confirmed
- ✗ Submission/execution errors
- ℹ Info messages

## Tech Stack

- **HTML5** - Semantic markup
- **CSS3** - Modern styling with CSS variables, animations, and grid/flexbox
- **Vanilla JavaScript** - No framework overhead
- **WebSocket API** - Real-time communication
- **LocalStorage API** - Client-side persistence

## Design Philosophy

### Color Palette
- Deep dark backgrounds (#0a0a0f, #16161f)
- Primary purple gradient (#6366f1 → #764ba2)
- Accent colors for success/warning/error states
- Thoughtful use of opacity and glassmorphism

### Animations
- Smooth transitions on all interactive elements
- Pulsing dots for active states
- Slide-in effects for new content
- Rotating background gradient for visual interest

### Typography
- Inter font family for modern, readable text
- Carefully scaled font sizes for hierarchy
- Monospace for technical data (IDs, timestamps)

## Browser Support

Works in all modern browsers that support:
- ES6+ JavaScript
- WebSocket API
- CSS Grid & Flexbox
- CSS Custom Properties (Variables)

Tested on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Customization

### Change API Endpoint
Edit `app.js`:
```javascript
const API_BASE_URL = 'http://localhost:3000';
const WS_BASE_URL = 'ws://localhost:3000';
```

### Modify Colors
Edit CSS variables in `styles.css`:
```css
:root {
    --primary: #6366f1;
    --background: #0a0a0f;
    /* ... more variables */
}
```

### Add More Tokens
Edit the select options in `index.html`:
```html
<option value="YOUR_TOKEN">YOUR_TOKEN</option>
```

## Screenshots

The interface includes:
- **Header** with animated logo and live status badge
- **Order Form** with token selection and amount input
- **Status Timeline** showing real-time order progression
- **Quote Details** displaying DEX routing information
- **Order History** with filterable past orders
- **Toast Notifications** for user feedback

## Troubleshooting

### WebSocket not connecting
- Ensure backend is running on port 3000
- Check browser console for connection errors
- Verify no firewall blocking WebSocket connections

### Orders not appearing in history
- Check browser localStorage is enabled
- Clear cache and try again
- Check console for JavaScript errors

### Styling issues
- Clear browser cache
- Ensure styles.css is loading correctly
- Check for CSS conflicts if embedding in another app

## Future Enhancements

Potential improvements:
- 📊 Real-time price charts
- 📈 Advanced order analytics
- 🔐 Wallet integration
- 💼 Portfolio view
- 🌙 Light/dark mode toggle
- 🌐 Multi-language support
- 📱 Progressive Web App (PWA) support

## License

ISC

---

**Built with** ❤️ **for Eternal Labs**
