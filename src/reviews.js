// Google reviews, shared by the homepage review wall and the dashboard's Reviews page.
// The owner picks which ones show on the site, which one leads, and writes the replies.
// SAMPLE DATA: these are placeholders so the page can be tried. Real reviews appear once Google is connected,
// and the review section on the site stays off until then.
import { KEYS, read, write } from './store.js';

export const GOOGLE_REVIEWS = [
  { id: 's1', name: 'Sample Reviewer A.', stars: 5, when: 'Sample', tag: 'Pot pie', text: 'This is a sample review. Real Google reviews will show here once the account is connected.', isNew: true },
  { id: 's2', name: 'Sample Reviewer B.', stars: 5, when: 'Sample', tag: 'Holiday pre-order', text: 'Another sample review, so you can try replying, hiding and pinning.', isNew: true },
  { id: 's3', name: 'Sample Reviewer C.', stars: 4, when: 'Sample', tag: 'Weekly order', text: 'A sample four star review with a small note, to see how replies look.' }
];

const DEFAULT = { hidden: [], pinned: null, replies: {}, showReplies: true };
export function reviewState() {
  const s = read(KEYS.reviews);
  return { ...DEFAULT, ...(s || {}), replies: { ...(s && s.replies) } };
}
export const saveReviews = (next) => write(KEYS.reviews, next);

export function siteReviews() {
  const st = reviewState();
  const list = GOOGLE_REVIEWS.filter((r) => !st.hidden.includes(r.id));
  list.sort((a, b) => (b.id === st.pinned) - (a.id === st.pinned));
  return list.map((r) => ({ ...r, reply: st.showReplies && st.replies[r.id] ? st.replies[r.id] : null }));
}
