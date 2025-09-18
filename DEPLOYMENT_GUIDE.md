# Deployment Guide: Vercel Frontend + Railway Backend

## Issues Identified and Solutions

### 1. Backend Configuration Issues

#### Problem: 404 Errors on API Endpoints
The frontend is receiving 404 errors when trying to access API endpoints like:
- `/api/partners?limit=1000`
- `/api/reviews?status=approved&limit=10`
- `/api/properties`
- `/api/blogs?status=published&limit=1000`
- `/api/wishlist`

#### Solution: Backend Deployment Configuration

**Step 1: Update Environment Variables on Railway**

In your Railway dashboard, set these environment variables:

```bash
# Database - Use MongoDB Atlas for production
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/amzproperties?retryWrites=true&w=majority

# JWT Configuration
JWT_SECRET=your-super-secure-production-jwt-secret
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=5000
NODE_ENV=production

# Admin Configuration
ADMIN_EMAIL=admin@amzproperties.com
ADMIN_PASSWORD=secure-admin-password

# CORS Configuration - Replace with your actual Vercel URL
FRONTEND_URL=https://your-vercel-app.vercel.app
```

**Step 2: Update Frontend API Base URL**

In your frontend code, update the API base URL to point to your Railway backend:

```javascript
// Replace localhost with your Railway backend URL
const API_BASE_URL = 'https://your-railway-app.railway.app'

// Or use environment variables
const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://your-railway-app.railway.app'
```

### 2. CORS Configuration

The backend has been updated with proper CORS configuration. Make sure to:

1. Replace `https://your-vercel-app.vercel.app` in `server.js` with your actual Vercel domain
2. Set the `FRONTEND_URL` environment variable on Railway

### 3. React Router Future Flag Warnings

Add these future flags to your React Router configuration in your frontend:

```javascript
// For BrowserRouter
<BrowserRouter
  future={{
    v7_startTransition: true,
    v7_relativeSplatPath: true,
  }}
>
  {/* Your routes */}
</BrowserRouter>

// For createBrowserRouter
const router = createBrowserRouter(routes, {
  future: {
    v7_startTransition: true,
    v7_relativeSplatPath: true,
    v7_fetcherPersist: true,
    v7_normalizeFormMethod: true,
    v7_partialHydration: true,
  },
});
```

### 4. React DevTools Warning

Install React DevTools browser extension: <mcreference link="https://reactjs.org/link/react-devtools" index="0">0</mcreference>

- [Chrome Extension](https://chrome.google.com/webstore/detail/react-developer-tools/fmkadmapgofadopljbjfkapdkoienihi)
- [Firefox Extension](https://addons.mozilla.org/en-US/firefox/addon/react-devtools/)
- [Edge Extension](https://microsoftedge.microsoft.com/addons/detail/react-developer-tools/gpphkfbcpidddadnkolkpfckpihlkkil)

### 5. Database Connection

**For Production:**
1. Create a MongoDB Atlas cluster
2. Get the connection string
3. Update the `MONGODB_URI` environment variable on Railway

**For Development:**
- Keep using the local MongoDB connection in your `.env` file

### 6. Deployment Steps

**Railway Backend:**
1. Connect your GitHub repository to Railway
2. Set all environment variables listed above
3. Deploy the service
4. Note the generated Railway URL

**Vercel Frontend:**
1. Update the API base URL in your frontend code
2. Set environment variables in Vercel dashboard:
   ```bash
   REACT_APP_API_URL=https://your-railway-app.railway.app
   ```
3. Redeploy your frontend

### 7. Testing the Connection

After deployment, test these endpoints:

```bash
# Health check
GET https://your-railway-app.railway.app/api/health

# Properties
GET https://your-railway-app.railway.app/api/properties

# Partners
GET https://your-railway-app.railway.app/api/partners

# Reviews
GET https://your-railway-app.railway.app/api/reviews

# Blogs
GET https://your-railway-app.railway.app/api/blogs

# Wishlist (requires authentication)
GET https://your-railway-app.railway.app/api/wishlist
```

### 8. Common Issues and Solutions

**Issue: Still getting 404 errors**
- Check that your Railway service is running
- Verify the Railway URL is correct
- Check Railway logs for errors

**Issue: CORS errors**
- Ensure `FRONTEND_URL` environment variable is set correctly on Railway
- Verify your Vercel domain is added to the allowed origins

**Issue: Database connection errors**
- Verify MongoDB Atlas connection string
- Check that your IP is whitelisted in MongoDB Atlas
- Ensure database user has proper permissions

### 9. Environment Variables Checklist

**Railway (Backend):**
- [ ] MONGODB_URI
- [ ] JWT_SECRET
- [ ] NODE_ENV=production
- [ ] PORT=5000
- [ ] FRONTEND_URL
- [ ] ADMIN_EMAIL
- [ ] ADMIN_PASSWORD

**Vercel (Frontend):**
- [ ] REACT_APP_API_URL

### 10. Monitoring and Debugging

**Railway Logs:**
- Check Railway dashboard for deployment and runtime logs
- Look for database connection errors
- Monitor API request logs

**Browser DevTools:**
- Check Network tab for failed requests
- Look for CORS errors in Console
- Verify API responses

This guide should resolve all the connection issues between your Vercel frontend and Railway backend.