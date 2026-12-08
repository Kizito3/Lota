interface Props {
  data: Record<string, unknown>;
}

/** Renders one schema.org JSON-LD block. Use once per page. */
const JsonLd = ({ data }: Props) => {
  return (
    <script
      id="page-json-ld"
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
};

export default JsonLd;
