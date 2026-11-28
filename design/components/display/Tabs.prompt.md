Switch between views; "pill" for compact view toggles, "line" for profile sections.
```jsx
<Tabs items={["Grid", "List"]} value={v} onChange={setV} />
<Tabs variant="line" items={["Overview", "Psychographics", "Market"]} value={tab} onChange={setTab} />
```