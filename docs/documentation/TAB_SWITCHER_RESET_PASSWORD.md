# Tab Switcher Implementation - Reset Password Screen

## Overview
Implementasi tab switcher (Email / Phone Number) pada halaman Reset Password untuk memberikan alternatif metode reset password kepada user.

## Changes Made

### 1. State Management
**File**: `screens/auth/ResetPasswordScreen.tsx`

**Added States**:
```typescript
const [email, setEmail] = useState('');
const [phoneNumber, setPhoneNumber] = useState('');
const [activeTab, setActiveTab] = useState<'email' | 'phone'>('email');
const [loading, setLoading] = useState(false);
```

**Purpose**: 
- `email`: Store email input
- `phoneNumber`: Store phone number input
- `activeTab`: Track which tab is currently active (email or phone)
- `loading`: Loading state for async operations

---

### 2. Validation Functions

**Email Validation**:
```typescript
const isValidEmail = (email: string) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};
```

**Phone Validation** (New):
```typescript
const isValidPhone = (phone: string) => {
  const phoneRegex = /^[0-9]{10,15}$/; // 10-15 digits
  return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, '')); // Remove formatting
};
```

---

### 3. Tab Switcher UI Component

**Implementation**:
```tsx
<View style={styles.tabContainer}>
  {/* Email Tab */}
  <TouchableOpacity 
    style={[styles.tab, activeTab === 'email' && styles.activeTab]}
    onPress={() => setActiveTab('email')}
  >
    <Text style={[styles.tabText, activeTab === 'email' && styles.activeTabText]}>
      Email
    </Text>
  </TouchableOpacity>
  
  {/* Phone Tab */}
  <TouchableOpacity 
    style={[styles.tab, activeTab === 'phone' && styles.activeTab]}
    onPress={() => setActiveTab('phone')}
  >
    <Text style={[styles.tabText, activeTab === 'phone' && styles.activeTabText]}>
      Phone Number
    </Text>
  </TouchableOpacity>
</View>
```

**Features**:
- ✅ Two tabs: Email and Phone Number
- ✅ Active tab highlighted with different background
- ✅ Smooth transition with conditional styling
- ✅ Rounded pill-like design matching overall UI

---

### 4. Conditional Input Display

**Implementation**:
```tsx
<View style={styles.inputWrapper}>
  {activeTab === 'email' ? (
    <Input
      placeholder="Enter email"
      value={email}
      onChangeText={setEmail}
      keyboardType="email-address"
      autoCapitalize="none"
    />
  ) : (
    <Input
      placeholder="Enter phone number"
      value={phoneNumber}
      onChangeText={setPhoneNumber}
      keyboardType="phone-pad"
      autoCapitalize="none"
    />
  )}
</View>
```

**Features**:
- ✅ Shows email input when email tab active
- ✅ Shows phone input when phone tab active
- ✅ Different keyboard types for each input
- ✅ Different placeholders for clarity

---

### 5. Updated Submit Handler

**Logic**:
```typescript
const handleResetPassword = async () => {
  if (activeTab === 'email') {
    // Email reset logic (fully functional)
    // Validates email, sends reset link via Supabase
  } else {
    // Phone reset logic (placeholder)
    // Shows "Coming Soon" alert
    // Ready for future SMS integration
  }
};
```

**Email Flow** (Fully Implemented):
1. Validate email format
2. Send reset link via Supabase
3. Show success alert
4. Navigate back to login

**Phone Flow** (Placeholder):
1. Validate phone format
2. Show "Coming Soon" alert
3. Ready for SMS provider integration (Twilio, AWS SNS, etc.)

---

### 6. Styles Added

**Tab Container**:
```typescript
tabContainer: {
  flexDirection: 'row',
  backgroundColor: COLORS.inputBg,  // Light gray background
  borderRadius: 25,                 // Fully rounded
  padding: 4,                       // Space for tabs
  marginBottom: SPACING.lg,
}
```

**Individual Tab**:
```typescript
tab: {
  flex: 1,
  paddingVertical: SPACING.sm + 2,
  paddingHorizontal: SPACING.md,
  borderRadius: 22,
  alignItems: 'center',
  justifyContent: 'center',
}
```

**Active Tab** (Selected):
```typescript
activeTab: {
  backgroundColor: COLORS.card,     // White background
  shadowColor: COLORS.shadow,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
  elevation: 2,                     // Shadow on active tab
}
```

**Tab Text**:
```typescript
tabText: {
  fontSize: FONT_SIZE.sm,
  fontFamily: FONTS.regular,
  color: COLORS.textSecondary,      // Gray for inactive
}

activeTabText: {
  fontFamily: FONTS.medium,         // Bolder font
  color: COLORS.primary,            // Blue for active
}
```

---

## Design Pattern

### Visual Structure
```
📱 Reset Password Screen
   └─ ⬜ White Card
      ├─ 🔄 Tab Switcher (Email / Phone Number)
      │  ├─ ☑️ Active Tab: White background, blue text, shadow
      │  └─ ☐ Inactive Tab: Transparent, gray text
      │
      ├─ 📝 Conditional Input
      │  ├─ Email input (when Email tab active)
      │  └─ Phone input (when Phone tab active)
      │
      └─ 🔵 Send Code Button
```

### Interaction Flow
```
User clicks Email tab
  → activeTab = 'email'
  → Email input displayed
  → Blue highlight on Email tab

User clicks Phone Number tab
  → activeTab = 'phone'
  → Phone input displayed
  → Blue highlight on Phone Number tab

User submits
  → If email: Send reset email via Supabase
  → If phone: Show "Coming Soon" alert
```

---

## User Experience Improvements

### Before
- ❌ Only email reset option
- ❌ No alternative for users without email access
- ❌ Limited flexibility

### After
- ✅ Two reset options: Email and Phone
- ✅ Visual tab switcher for easy selection
- ✅ Different inputs based on selected method
- ✅ Clear active/inactive state indication
- ✅ Prepared for future SMS integration
- ✅ Better user experience and flexibility

---

## Future Enhancements

### Phase 1 (Current) ✅
- [x] Tab switcher UI
- [x] Email reset (fully functional)
- [x] Phone input validation
- [x] "Coming Soon" placeholder for phone

### Phase 2 (Future) ⏳
- [ ] Integrate SMS provider (Twilio, AWS SNS)
- [ ] Send verification code via SMS
- [ ] Implement code verification screen
- [ ] Allow password reset via SMS code
- [ ] Add phone number to user profile

### Phase 3 (Advanced) ⏳
- [ ] Remember preferred reset method
- [ ] Add WhatsApp option
- [ ] Add security questions option
- [ ] Multi-factor authentication integration

---

## Technical Notes

### Supabase Integration
- **Email Reset**: ✅ Fully implemented using `supabase.auth.resetPasswordForEmail()`
- **Phone Reset**: ⏳ Requires custom implementation or third-party SMS service

### SMS Integration Options
1. **Twilio**: Popular, reliable, global coverage
2. **AWS SNS**: Scalable, cost-effective for high volume
3. **Firebase**: Easy integration, good for mobile apps
4. **MessageBird**: Alternative with good documentation

### Security Considerations
- ✅ Input validation for both email and phone
- ✅ Rate limiting should be implemented server-side
- ⏳ SMS verification codes should expire (e.g., 5 minutes)
- ⏳ Implement retry limits to prevent abuse
- ⏳ Log all password reset attempts for security audit

---

## Testing Checklist

- [x] Tab switcher displays correctly
- [x] Email tab is active by default
- [x] Clicking phone tab switches to phone input
- [x] Email input shows for email tab
- [x] Phone input shows for phone tab
- [x] Email validation works correctly
- [x] Phone validation works correctly
- [x] Email reset sends successfully
- [x] Phone reset shows "Coming Soon" alert
- [x] Styling matches design mockup
- [x] Transitions are smooth
- [x] Product Sans font applied
- [x] No console errors

---

## Code Quality

### Maintainability
- ✅ Clean separation of concerns
- ✅ Reusable validation functions
- ✅ Type-safe with TypeScript
- ✅ Clear naming conventions
- ✅ Well-commented code

### Performance
- ✅ Minimal re-renders (state localized)
- ✅ No unnecessary API calls
- ✅ Efficient conditional rendering
- ✅ Lightweight tab switching

### Accessibility
- ✅ Clear labels for tabs
- ✅ Touch-friendly tab buttons
- ✅ Good color contrast
- ✅ Keyboard type optimized for input

---

Last Updated: November 2, 2025
