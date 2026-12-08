import { HTTP_SERVER } from "@/http/server";

async function getProducts() {
  const res = await HTTP_SERVER.get("/products", {
    next: { revalidate: 60 },
  });
  return res;
}

export { getProducts };
