import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../server.js";

test("fitment honors exact configuration, sample status and production restrictions", async () => {
  const a = client();
  await a("/auth/register", "POST", {
    name: "Fitment tester",
    email: "fitment@example.com",
    password: "test password long enough",
  });
  let response = await a("/vehicles", "POST", vehicle);
  const id = response.data[0].id;
  const db = app.locals.db;
  let listings = (await a("/listings")).data;
  assert.equal(
    listings.find((l) => l.id === "demo-lamp").fitment.status,
    "not compatible",
  );
  db.prepare(
    "UPDATE compatibility SET status='confirmed' WHERE id='pads'",
  ).run();
  assert.equal(
    (await a("/listings/demo-pads")).data.fitment.status,
    "needs verification",
  );
  db.prepare("UPDATE parts SET sample=0 WHERE id='pads'").run();
  db.prepare(
    "UPDATE compatibility SET production_start='2016-09-01',production_end='2017-06-30' WHERE id='pads'",
  ).run();
  assert.equal(
    (await a("/listings/demo-pads")).data.fitment.status,
    "needs verification",
  );
  await a("/vehicles/" + id, "PUT", {
    ...vehicle,
    production_start: "2017-01-01",
  });
  assert.equal(
    (await a("/listings/demo-pads")).data.fitment.status,
    "confirmed",
  );
  await a("/vehicles/" + id, "PUT", {
    ...vehicle,
    production_start: "2018-01-01",
  });
  assert.equal(
    (await a("/listings/demo-pads")).data.fitment.status,
    "not compatible",
  );
  assert.equal(
    (
      await a("/vehicles/" + id, "PUT", {
        ...vehicle,
        production_start: "2017-99-99",
      })
    ).status,
    400,
  );
  db.prepare(
    "UPDATE compatibility SET status='needs verification',production_start=NULL,production_end=NULL WHERE id='pads'",
  ).run();
  db.prepare("UPDATE parts SET sample=1 WHERE id='pads'").run();
  const seller = (await a("/sellers/sample-seller")).data;
  assert.equal(seller.sales, 0);
  assert.equal(seller.reviews[0].sample, 1);
});

let server, base, app, dir;
before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "mobilemechanic-api-"));
  app = createApp({ dataDir: dir });
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((r) => server.close(r));
  app.locals.db.close();
  if (
    path
      .resolve(dir)
      .startsWith(path.resolve(tmpdir()) + path.sep + "mobilemechanic-api-")
  )
    rmSync(dir, { recursive: true, force: true });
});
function client() {
  let cookie = "";
  return async (url, method = "GET", body) => {
    const res = await fetch(base + "/api" + url, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.headers.get("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    return {
      status: res.status,
      data: await res.json(),
      headers: res.headers,
      cookie,
    };
  };
}
const vehicle = {
  make: "Acura",
  model: "MDX",
  year: 2017,
  trim: "Technology Package",
  engine: "3.5L V6",
  drivetrain: "SH-AWD",
  vin: "5FRYD4H58HB000001",
  mileage: 80000,
  nickname: "Daily driver",
};
const listing = {
  title: "Test alternator",
  description: "Real user test listing",
  category_id: "electrical",
  manufacturer: "Test supplier",
  part_number: "TEST-123",
  condition: "Used",
  defects: "Scuffed housing",
  price: 89,
  quantity: 1,
  compatibility_basis: "Unknown. Confirm with manufacturer.",
  configuration_id: "mdx-demo",
  location: "Chicago, IL",
  fulfillment: "Local pickup",
  return_policy: "Inspect before purchase.",
  status: "active",
};
test("accounts, private garages, fitment, inventory, messaging and review boundaries", async () => {
  const a = client(),
    b = client(),
    anonymous = client();
  assert.equal((await anonymous("/vehicles")).status, 401);
  const u1 = await a("/auth/register", "POST", {
    name: "Owner One",
    email: "one@example.com",
    password: "correct horse battery",
  });
  const u2 = await b("/auth/register", "POST", {
    name: "Owner Two",
    email: "two@example.com",
    password: "correct horse battery",
  });
  assert.equal(u1.status, 201);
  assert.match(u1.headers.get("set-cookie"), /HttpOnly/);
  assert.match(u1.headers.get("set-cookie"), /SameSite=Lax/);
  assert.equal(
    (
      await a("/auth/register", "POST", {
        name: "Duplicate",
        email: "one@example.com",
        password: "correct horse battery",
      })
    ).status,
    409,
  );
  assert.equal(
    (await a("/vehicles", "POST", { ...vehicle, vin: "INVALID" })).status,
    400,
  );
  assert.equal(
    (await a("/vin/decode", "POST", { vin: "1111111111111111I" })).status,
    400,
  );
  assert.equal(
    (await a("/vin/decode", "POST", { vin: "5FRYD4H50HB000001" })).status,
    400,
  );
  let result = await a("/vehicles", "POST", vehicle);
  assert.equal(result.status, 200);
  const first = result.data[0];
  assert.equal(first.vin, vehicle.vin);
  assert.equal(first.active, 1);
  result = await a("/vehicles", "POST", {
    ...vehicle,
    nickname: "Second",
    vin: "",
  });
  const second = result.data.find((v) => v.id !== first.id);
  assert.equal(second.active, 1);
  assert.equal(result.data.find((v) => v.id === first.id).active, 0);
  result = await a("/vehicles/" + first.id + "/active", "PATCH", {});
  assert.equal(result.data.find((v) => v.id === first.id).active, 1);
  assert.equal((await b("/vehicles")).data.length, 0);
  for (const [method, suffix, body] of [
    ["PUT", "", vehicle],
    ["DELETE", "", {}],
    ["PATCH", "/active", {}],
  ])
    assert.equal(
      (await b("/vehicles/" + first.id + suffix, method, body)).status,
      404,
    );
  result = await a("/vehicles/" + first.id, "PUT", {
    ...vehicle,
    nickname: "Updated",
  });
  assert.equal(result.data.find((v) => v.id === first.id).nickname, "Updated");
  const items = (await a("/listings")).data;
  assert.ok(items.every((l) => l.fitment.status !== "confirmed"));
  assert.ok(items.every((l) => !JSON.stringify(l).includes(vehicle.vin)));
  const incompatible = await a("/vehicles", "POST", {
    ...vehicle,
    make: "Toyota",
    model: "RAV4",
    year: 2020,
  });
  assert.equal(incompatible.status, 200);
  assert.ok(
    (await a("/listings")).data.every(
      (l) => l.fitment.status === "not compatible",
    ),
  );
  const created = await a("/listings", "POST", listing);
  assert.equal(created.status, 201);
  const lid = created.data.id;
  assert.equal(
    (await b("/listings/" + lid, "PUT", { ...listing, title: "Hijacked" }))
      .status,
    404,
  );
  assert.equal(
    (
      await a("/listings/" + lid, "PUT", {
        ...listing,
        title: "Updated alternator",
        quantity: 2,
      })
    ).status,
    200,
  );
  assert.equal((await a("/listings/" + lid)).data.quantity, 2);
  assert.equal(
    (await b("/listings/" + lid + "/save", "POST", {})).data.saved,
    true,
  );
  assert.equal(
    (await b("/listings/" + lid + "/save", "POST", {})).data.saved,
    false,
  );
  assert.equal(
    (
      await a("/conversations", "POST", {
        listing_id: lid,
        body: "Self message",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await b("/conversations", "POST", {
        listing_id: "demo-pads",
        body: "Sample message",
      })
    ).status,
    400,
  );
  const convo = await b("/conversations", "POST", {
    listing_id: lid,
    body: "Is it available?",
  });
  assert.equal(convo.status, 201);
  assert.equal(
    (await a("/conversations/" + convo.data.id)).data[0].body,
    "Is it available?",
  );
  assert.equal(
    (
      await a("/conversations/" + convo.data.id, "POST", {
        body: "Yes, please confirm fitment.",
      })
    ).status,
    201,
  );
  const c = client();
  await c("/auth/register", "POST", {
    name: "Third",
    email: "third@example.com",
    password: "correct horse battery",
  });
  assert.equal((await c("/conversations/" + convo.data.id)).status, 404);
  assert.equal(
    (await c("/conversations/" + convo.data.id, "POST", { body: "Intrusion" }))
      .status,
    404,
  );
  const review = {
    order_id: "missing",
    rating: 5,
    body: "Good",
    accuracy: 5,
    communication: 5,
    shipping: 5,
  };
  assert.equal((await b("/reviews", "POST", review)).status, 403);
  assert.equal((await a("/admin")).status, 403);
  // A trusted integration would create completed orders. Only the test fixture writes these directly.
  const db = app.locals.db;
  db.prepare(
    "INSERT INTO orders(id,listing_id,buyer_id,seller_id,status,payment_reference) VALUES(?,?,?,?,?,?)",
  ).run(
    "eligible",
    lid,
    u2.data.id,
    u1.data.id,
    "completed",
    "test-provider-reference",
  );
  assert.equal(
    (await a("/reviews", "POST", { ...review, order_id: "eligible" })).status,
    403,
  );
  assert.equal(
    (await c("/reviews", "POST", { ...review, order_id: "eligible" })).status,
    403,
  );
  const reviewed = await b("/reviews", "POST", {
    ...review,
    order_id: "eligible",
  });
  assert.equal(reviewed.status, 201);
  assert.equal(
    (await b("/reviews", "POST", { ...review, order_id: "eligible" })).status,
    409,
  );
  assert.equal(
    (
      await a("/reviews/" + reviewed.data.id + "/response", "POST", {
        response: "Thank you",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await c("/reviews/" + reviewed.data.id + "/response", "POST", {
        response: "Fake seller",
      })
    ).status,
    404,
  );
  const seller = (await anonymous("/sellers/" + u1.data.id)).data;
  assert.equal(seller.sales, 1);
  assert.equal(seller.rating, 5);
  assert.equal(seller.email, undefined);
  assert.equal(seller.password, undefined);
  assert.equal(
    (
      await b("/reports", "POST", {
        target_type: "review",
        target_id: reviewed.data.id,
        reason: "Please check",
      })
    ).status,
    201,
  );
  assert.equal(
    (await a("/listings/" + lid, "PUT", { ...listing, status: "archived" }))
      .status,
    200,
  );
  assert.equal((await b("/listings/" + lid)).status, 404);
  assert.equal((await a("/vehicles/" + second.id, "DELETE", {})).status, 200);
  await a("/auth/logout", "POST", {});
  assert.equal((await a("/vehicles")).status, 401);
  assert.equal(
    (
      await a("/auth/login", "POST", {
        email: "one@example.com",
        password: "wrong",
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await a("/auth/login", "POST", {
        email: "one@example.com",
        password: "correct horse battery",
      })
    ).status,
    200,
  );
  assert.ok((await a("/vehicles")).data.some((v) => v.nickname === "Updated"));
});
test("cross-origin writes are rejected and uploads enforce ownership and image type", async () => {
  const a = client();
  await a("/auth/login", "POST", {
    email: "one@example.com",
    password: "correct horse battery",
  });
  const l = await a("/listings", "POST", listing);
  const cross = await fetch(base + "/api/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      origin: "https://malicious.invalid",
    },
    body: "{}",
  });
  assert.equal(cross.status, 403);
  const auth = await a("/me");
  const fake = new FormData();
  fake.append(
    "photo",
    new Blob(['<svg onload="alert(1)"></svg>'], { type: "image/svg+xml" }),
    "bad.svg",
  );
  let response = await fetch(base + "/api/listings/" + l.data.id + "/photos", {
    method: "POST",
    headers: { cookie: auth.cookie },
    body: fake,
  });
  assert.equal(response.status, 400);
  const image = new FormData();
  image.append(
    "photo",
    new Blob(
      [
        Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=",
          "base64",
        ),
      ],
      { type: "image/png" },
    ),
    "pixel.png",
  );
  response = await fetch(base + "/api/listings/" + l.data.id + "/photos", {
    method: "POST",
    headers: { cookie: auth.cookie },
    body: image,
  });
  assert.equal(response.status, 201);
  const photo = await response.json();
  assert.equal((await fetch(base + "/api/photos/" + photo.id)).status, 200);
  assert.equal(
    (
      await a("/listings/" + l.data.id + "/photos", "PUT", {
        ids: [photo.id, photo.id],
      })
    ).status,
    400,
  );
  assert.equal(
    (await a("/listings/" + l.data.id + "/photos", "PUT", { ids: [photo.id] }))
      .status,
    200,
  );
  const b = client();
  await b("/auth/login", "POST", {
    email: "two@example.com",
    password: "correct horse battery",
  });
  assert.equal(
    (await b("/listings/" + l.data.id + "/photos", "PUT", { ids: [photo.id] }))
      .status,
    404,
  );
  assert.equal(
    (
      await b(
        "/listings/" + l.data.id + "/photos/" + photo.id,
        "DELETE",
        {},
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await a(
        "/listings/" + l.data.id + "/photos/" + photo.id,
        "DELETE",
        {},
      )
    ).status,
    200,
  );
  assert.equal((await fetch(base + "/api/photos/" + photo.id)).status, 404);
  await a("/listings/" + l.data.id, "PUT", { ...listing, status: "archived" });
  assert.equal((await fetch(base + "/api/photos/" + photo.id)).status, 404);
});

test("administrator actions are role protected and audited", async () => {
  const admin = client(),
    normal = client();
  await admin("/auth/register", "POST", {
    name: "Admin test",
    email: "admin@example.com",
    password: "test administrator password",
  });
  await normal("/auth/login", "POST", {
    email: "two@example.com",
    password: "correct horse battery",
  });
  assert.equal((await admin("/admin")).status, 403);
  app.locals.db
    .prepare("UPDATE users SET role='admin' WHERE email='admin@example.com'")
    .run();
  const report = await normal("/reports", "POST", {
    target_type: "listing",
    target_id: "demo-filter",
    reason: "Test moderation concern",
  });
  assert.equal(
    (
      await normal("/admin/reports/" + report.data.id, "POST", {
        action: "archive listing",
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await admin("/admin/reports/" + report.data.id, "POST", {
        action: "archive listing",
      })
    ).status,
    200,
  );
  assert.equal((await normal("/listings/demo-filter")).status, 404);
  assert.ok(
    app.locals.db
      .prepare("SELECT id FROM moderation_actions WHERE report_id=?")
      .get(report.data.id),
  );
  assert.equal(
    (
      await admin("/admin/sources/owners-guide", "PUT", {
        title: "Owner guide",
        url: "https://example.com/reference",
        reviewed: "2026-10-28",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await normal("/admin/sources/owners-guide", "PUT", {
        title: "Tampered",
        url: "https://example.com",
        reviewed: "2026-10-28",
      })
    ).status,
    403,
  );
});

test("catalog endpoint exposes complete categories, components, and general issues", async () => {
  const anonymous = client();
  const res = await anonymous("/catalog");
  assert.equal(res.status, 200);
  assert.equal(res.data.categories.length, 8);
  assert.equal(res.data.components.length, 9);
  assert.equal(res.data.issues.length, 5);
  assert.ok(res.data.issues.some((i) => i.component_id === "alternator"));
});