/** A light sheet for the main content, with supporting detail on the dark frame below it. */
export default function Layout({ header, children, below }) {
  return (
    <>
      <div className="sheet">
        {header}
        <main>{children}</main>
      </div>
      {below && <div className="below">{below}</div>}
    </>
  );
}
