#!/bin/bash
# Check if ChatScreen is making Supabase requests
# Run while ChatScreen is open

echo "🔍 Checking ChatScreen integration..."
echo ""
echo "Expected behavior:"
echo "✅ Network requests every 5 seconds to Supabase"
echo "✅ URL pattern: https://*.supabase.co/rest/v1/chat_rooms"
echo ""
echo "How to verify:"
echo "1. Open ChatScreen in app"
echo "2. Open React Native Debugger or Chrome DevTools"
echo "3. Go to Network tab"
echo "4. Look for repeating requests to 'chat_rooms'"
echo ""
echo "✅ INTEGRATED if you see:"
echo "   - GET /rest/v1/chat_rooms (every 5s)"
echo "   - Status: 200 OK"
echo "   - Headers: apikey, Authorization"
echo ""
echo "❌ NOT INTEGRATED if you see:"
echo "   - No requests to Supabase"
echo "   - Or only auth requests, no chat_rooms"
