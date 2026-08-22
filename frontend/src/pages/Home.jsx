export default function Home() {
  return (
    <div className="page">
      <h1>Ask SpecterAI anything...</h1>
      {/* TODO: shared InputBar component (textarea + toolbar + source chips)
          gets built once the Assistant module's query lifecycle is implemented.
          Reused across Home, Assistant, and Knowledge. */}
      <p className="placeholder-note">Input bar + suggested task cards go here.</p>
    </div>
  );
}
