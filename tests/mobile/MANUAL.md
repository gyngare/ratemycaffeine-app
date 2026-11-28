# Manual mobile checklist (real phones)

The automated suite (`pnpm test:mobile`) emulates phones. A few things only show up on a real device, so run this list before a release. It takes about 15 minutes per phone.

**Phones:** one iPhone (Safari) and one Android phone (Chrome). Open the live site or `http://<your PC's IP>:3000` on the same Wi-Fi.

## Every release
- [ ] **Home:** the first screen shows the main button without scrolling.
- [ ] **Tap feel:** a tap on any chip, tab or card responds instantly (highlight, progress bar or loader), even on mobile data.
- [ ] **Typing:** tapping the cafe search does not zoom the page. The keyboard shows a Search key.
- [ ] **Bottom tab bar:**
  - The bar sits above the home indicator (iPhone) or gesture bar (Android). Nothing is hidden behind it.
  - Each tab switches pages. The active tab lights up straight away.
- [ ] **Cafes:**
  - Area chips scroll sideways smoothly. The chosen chip stays in view after the page loads.
  - Scrolling to the bottom loads more cafes.
- [ ] **Cafe page:**
  - The Check in / Directions / Save bar stays at the bottom while scrolling.
  - Photos swipe sideways. In the full screen view, swipe down closes and double tap likes.
- [ ] **Check in:**
  - "Take photo" opens the camera. "Choose" opens the gallery.
  - The submit button stays visible above the keyboard.
  - The success screen plays the stamp and confetti. Share opens the phone's share sheet with the story image.
- [ ] **Battle:**
  - The tap gives a ting (sound on) and a short vibration (Android).
  - Confetti plays, and the next round appears within about a second.
  - The mute button works and is remembered.
- [ ] **Rotation:** turning the phone sideways on any page keeps everything usable.

## Install and offline (PWA)
- [ ] **Android:** after the second visit, an "Add to home screen" offer appears. Installing gives a ratemycaffeine icon that opens without browser bars.
- [ ] **iPhone:** Share → Add to Home Screen. The icon opens full screen with the dark status bar.
- [ ] **Offline:**
  - Turn on airplane mode and open a cafe you visited before. It loads from cache.
  - An unvisited page shows the offline screen with the pixel cup.
- [ ] **Push (installed app only on iPhone):**
  - Allow notifications when asked after a vote round or check in.
  - Ask the site owner to send a test push. It arrives, and tapping it opens the right page.
  - Turning notifications off in the passport stops them.

## Accessibility quick pass
- [ ] **Large text:** set the phone's text size to the largest. Buttons and labels still fit, with nothing cut off.
- [ ] **Screen reader** (VoiceOver on iPhone, TalkBack on Android):
  - Swipe through the battle page. Each card reads its drink and cafe, and double tap votes.
  - The tab bar announces the current tab.
- [ ] **Reduce motion:** with it turned on in the phone's settings, no confetti or sliding plays, and everything still works.

## Slow network
- [ ] **Chrome on Android:** on a slow connection (or Chrome DevTools remote debugging with "Slow 4G"), every navigation shows the loader within half a second and never shows a blank screen.
