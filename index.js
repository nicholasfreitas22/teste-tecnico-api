const BASE_URL = "https://testejuniorsupper.vercel.app";
const EMAIL = "junior@teste.com";
const PASSWORD = "teste123";

let token = null;
let tokenExpiresAt = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function login() {
  const res = await fetch(BASE_URL + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });

  if (!res.ok) {
    throw new Error("Falha no login: " + res.status);
  }

  const data = await res.json();
  token = data.accessToken;
  tokenExpiresAt = Date.now() + data.expiresIn * 1000;
}

async function getValidToken() {
  if (!token || Date.now() > tokenExpiresAt - 5000) {
    await login();
  }
  return token;
}

async function apiRequest(path, options = {}) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const t = await getValidToken();

    const res = await fetch(BASE_URL + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
            Authorization: "Token " + t,
            "X-Client-Version": "1.0",
      },
    });

    if (res.status === 429) {
    const wait = Number(res.headers.get("Retry-After")) || 1;
    await sleep(wait * 1000);
    continue;
    }

    if (res.status === 401) {
      token = null;
      continue;
    }

    return { status: res.status, body: await res.json() };
  }

  throw new Error("Muitas tentativas em " + path);
}


async function fetchAllProducts(category) {
  const all = [];
  let cursor = null;

  do {
    const params = new URLSearchParams({ category });
    if (cursor) {
      params.set("cursor", cursor);
    }

    const { body } = await apiRequest("/api/products?" + params);

    all.push(...body.results);
    cursor = body.nextCursor;
  } while (cursor !== null);

  return all;
}


async function createOrder(productId) {
  const { body } = await apiRequest("/api/orders", {
    method: "POST",
    body: JSON.stringify({ productId, quantity: 1 }),
  });

  if (body.success === true) {
    return "success";
  }

  if (body.success === false && body.error === "insufficient_stock") {
  return "no_stock";
 }

  return "error";
}

async function main() {
  try {
    const products = await fetchAllProducts("eletronicos");

    let success = 0;
    let noStock = 0;
    let errors = 0;

    for (const product of products) {
      try {
        const result = await createOrder(product.id);

        if (result === "success") success++;
        else if (result === "no_stock") noStock++;
        else errors++;
      } catch (err) {
        errors++;
        console.error("Erro no produto " + product.id + ":", err.message);
      }
    }

    console.log("Pedidos com sucesso:", success);
    console.log("Falhas por falta de estoque:", noStock);
    console.log("Outros erros:", errors);
  } catch (err) {
    console.error("Erro geral:", err.message);
  }
}

main();