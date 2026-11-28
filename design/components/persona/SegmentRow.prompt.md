One row in the segment list: rank, persona avatar, name + type, pain and urgency levels (1–4 bars + word, full sentence on hover), estimated size. The engine sends business fit and ease of reach as 0, so the row doesn't show them.
```jsx
<SegmentRow rank={1} name="Solo clinic owners" segmentType="Business" personaName="Maya Okafor" pain={{ label: "Very high", value: 4 }} urgency={{ label: "Immediate", value: 4 }} estimatedSize={48000} />
```
