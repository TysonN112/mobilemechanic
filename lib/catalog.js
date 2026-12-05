export const categories = [
  "Exterior",
  "Interior",
  "Engine",
  "Brakes",
  "Suspension",
  "Electrical",
  "Cooling",
  "Drivetrain",
];
export const components = [
  [
    "battery",
    "Electrical",
    "Battery",
    "Stores electrical energy to start the engine and power electronics.",
    "Under the hood, toward the front.",
    "Alternator, starter, battery cables",
    "Slow cranking, clicking, dim lights",
    "With the car off, look for corrosion or loose connections. Have the battery and charging system tested.",
  ],
  [
    "alternator",
    "Electrical",
    "Alternator",
    "Recharges the battery and powers electrical equipment while the engine runs.",
    "Mounted on the engine and driven by a belt.",
    "Battery, drive belt, tensioner",
    "Battery warning light, dim lights, repeated flat battery",
    "Note which warning lights appear. A shop can test charging voltage and the belt.",
  ],
  [
    "brake-pads",
    "Brakes",
    "Brake pads & rotors",
    "Use friction to slow the wheels when you press the brake pedal.",
    "Behind each wheel.",
    "Caliper, brake fluid, wheel hub",
    "Squealing, grinding, vibration while braking",
    "Observe when the noise occurs. Grinding, reduced braking, or a soft pedal needs professional inspection before further driving.",
  ],
  [
    "engine",
    "Engine",
    "Engine & air intake",
    "Turns fuel and air into the power that moves your vehicle.",
    "In the engine bay.",
    "Air filter, spark plugs, fuel system",
    "Rough idle, reduced power, check-engine light",
    "Record warning lights and when the symptom happens. Do not clear fault codes before inspection.",
  ],
  [
    "radiator",
    "Cooling",
    "Radiator",
    "Helps release heat from engine coolant.",
    "At the front, behind the grille.",
    "Coolant hoses, thermostat, water pump",
    "High temperature, coolant leak, steam",
    "Stop safely if overheating. Let the engine cool completely; never open a hot coolant cap.",
  ],
  [
    "strut",
    "Suspension",
    "Struts & dampers",
    "Control bouncing and help keep tires in contact with the road.",
    "At the wheel assemblies.",
    "Springs, control arms, tires",
    "Bouncing, clunks, uneven tire wear",
    "Look for uneven tire wear while parked. Have handling changes or clunks inspected.",
  ],
  [
    "transmission",
    "Drivetrain",
    "Transmission",
    "Transfers engine power to the wheels through different gear ratios.",
    "Next to the engine.",
    "Driveshaft, differential, axles",
    "Delayed shifts, shudder, slipping",
    "Note speed and temperature when it happens. Have leaks and new shifting problems checked.",
  ],
  [
    "headlight",
    "Exterior",
    "Headlights",
    "Light the road and help other people see your car.",
    "At the front corners.",
    "Bulbs, fuses, wiring",
    "Dim beam, flickering, light not working",
    "With the car parked, compare both lights. Consult the manual before replacing electrical parts.",
  ],
  [
    "cabin-filter",
    "Interior",
    "Cabin air filter",
    "Filters dust and pollen from air entering the cabin.",
    "Usually behind the glove compartment; confirm in your manual.",
    "Blower motor, air conditioning",
    "Weak airflow, musty smell",
    "Compare airflow settings and check the model-specific maintenance instructions.",
  ],
].map(([id, category, name, purpose, location, related, symptoms, checks]) => ({
  id,
  category_id: category.toLowerCase(),
  name,
  purpose,
  location,
  related,
  symptoms,
  checks,
}));
export const sourceURL =
  "https://techinfo.honda.com/rjanisis/pubs/QS/AH/BTZ51717OG/enu/BTZ51717OG.pdf";
export function seedSampleReview(db, hash) {
  if (db.prepare("SELECT id FROM orders WHERE id='sample-order'").get())
    return;
  db.prepare(
    "INSERT OR IGNORE INTO users(id,email,password,name,role) VALUES(?,?,?,?,?)",
  ).run(
    "sample-buyer",
    "buyer@example.invalid",
    hash(crypto.randomUUID()),
    "Example Buyer",
    "sample",
  );
  db.prepare(
    "INSERT OR IGNORE INTO orders(id,listing_id,buyer_id,seller_id,status) VALUES(?,?,?,?,?)",
  ).run(
    "sample-order",
    "demo-pads",
    "sample-buyer",
    "sample-seller",
    "demonstration",
  );
  db.prepare(
    "INSERT OR IGNORE INTO reviews(id,order_id,author_id,seller_id,rating,body,accuracy,communication,shipping,sample) VALUES(?,?,?,?,?,?,?,?,?,?)",
  ).run(
    "sample-review",
    "sample-order",
    "sample-buyer",
    "sample-seller",
    4,
    "Sample review for demonstrating the profile layout. No real purchase took place.",
    4,
    5,
    4,
    1,
  );
}
export function seed(db, hash) {
  if (db.prepare("SELECT id FROM components LIMIT 1").get()) return;
  const insert = (table, obj) =>
    db
      .prepare(
        `INSERT INTO ${table} (${Object.keys(obj).join(",")}) VALUES (${Object.keys(
          obj,
        )
          .map(() => "?")
          .join(",")})`,
      )
      .run(...Object.values(obj));
  for (const name of categories)
    insert("categories", { id: name.toLowerCase(), name });
  insert("configurations", {
    id: "mdx-demo",
    make: "Acura",
    model: "MDX",
    year: 2017,
    trim: "Technology Package",
    engine: "3.5L V6",
    drivetrain: "SH-AWD",
    sample: 1,
  });
  insert("users", {
    id: "sample-seller",
    email: "seller@example.invalid",
    password: hash("disabled-" + crypto.randomUUID()),
    name: "Northside Auto Parts",
    role: "sample",
  });
  insert("sources", {
    id: "owners-guide",
    title: "2017 Acura MDX Owner’s Guide",
    url: sourceURL,
    reviewed: "2026-10-28",
  });
  components.forEach((c) => {
    insert("components", c);
    insert("lessons", {
      id: c.id,
      component_id: c.id,
      title: `Get to know your ${c.name.toLowerCase()}`,
      body: `${c.purpose}\n\nWhere to look: ${c.location}\n\nWhat you might notice: ${c.symptoms}. These symptoms can have several causes.\n\nA useful first step: ${c.checks}\n\nThis is general educational content, not a repair procedure or a diagnosis. Follow the guide for your exact vehicle and ask a qualified technician when unsure.`,
      minutes: 3,
      source_id: "owners-guide",
    });
  });
  const samples = [
    [
      "pads",
      "brake-pads",
      "Example Parts Co.",
      "DEMO-BP-101",
      "Ceramic front brake pad set",
      68,
      "New",
    ],
    [
      "alternator",
      "alternator",
      "Example Reman",
      "DEMO-ALT-220",
      "Remanufactured alternator",
      149,
      "Remanufactured",
    ],
    [
      "filter",
      "cabin-filter",
      "Example Air",
      "DEMO-CF-12",
      "Cabin air filter",
      24,
      "New",
    ],
    [
      "lamp",
      "headlight",
      "Example Lighting",
      "DEMO-HL-70",
      "Passenger headlight assembly",
      185,
      "Used",
    ],
  ];
  samples.forEach(
    ([id, component, manufacturer, number, name, price, condition], i) => {
      insert("parts", {
        id,
        component_id: component,
        manufacturer,
        part_number: number,
        name,
        sample: 1,
      });
      insert("compatibility", {
        id,
        part_id: id,
        configuration_id: "mdx-demo",
        status: i === 3 ? "not compatible" : "needs verification",
        basis:
          i === 3
            ? "Demonstration mismatch: different headlight configuration."
            : "Illustrative catalog only. No manufacturer fitment data connected; confirm exact configuration, production date and part number.",
      });
      insert("listings", {
        id: `demo-${id}`,
        seller_id: "sample-seller",
        part_id: id,
        title: name,
        description:
          "Sample listing for exploring the marketplace. This item is not available to purchase. Photos and fitment must be confirmed with a real seller.",
        category_id: components.find((c) => c.id === component).category_id,
        manufacturer,
        part_number: number,
        condition,
        defects:
          condition === "Used"
            ? "Example cosmetic scuffs; mounting tabs require inspection."
            : "None stated in this sample.",
        price,
        currency: "USD",
        quantity: 1,
        compatibility_basis: "Sample seller claim only; not verified fitment.",
        configuration_id: "mdx-demo",
        location: "Chicago, IL",
        fulfillment: "Shipping or local pickup",
        return_policy: "Sample policy: ask seller before purchase.",
        sample: 1,
      });
    },
  );
  const issueTitles = {
    battery: "Slow or difficult starting",
    alternator: "Battery warning light or dimming headlights",
    "brake-pads": "Noise or vibration when braking",
    radiator: "Engine temperature rising",
    strut: "Bouncing or clunking over bumps",
  };
  Object.entries(issueTitles).forEach(([id, title]) => {
    const c = components.find((x) => x.id === id);
    insert("issues", {
      id,
      configuration_id: "mdx-demo",
      component_id: id,
      title,
      symptoms: c.symptoms,
      explanation:
        c.purpose + " Similar symptoms can come from other components.",
      checks: c.checks,
      kind: "General automotive issue · demonstration",
      source_id: "owners-guide",
      reviewed: "2026-10-28",
      sample: 1,
    });
  });
}