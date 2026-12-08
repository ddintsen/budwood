// A paper tag hung on a tree of the 3D scene or of its still.
export function TagCard({ tag, hold, class: cls, style }) {
  return (
    <aside ref={hold} class={cls} style={style}>
      <h2>{tag.name}</h2>
      <p>
        <span class="wide">{tag.origin}</span>
        <span class="narrow">{tag.short ?? tag.origin}</span>
      </p>
    </aside>
  );
}
