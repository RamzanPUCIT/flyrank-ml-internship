# Reflection

**Hardest part.** Making the AI part safe enough to put in front of a shopkeeper. The model reads Roman Urdu well, but
it can also "helpfully" invent an item. I stopped trusting its text: it must answer through a tool with a fixed schema,
every product id is checked against the catalogue, prices never come from the model, and if anything goes wrong the
offline parser takes over. The screen always says which one read the order.

**What I would do differently.** Start with the backend connection on day one. Keeping data in localStorage made the
demo easy to deploy on a static host, but it means data does not move between devices, and the API key has to live in
the browser. A small server route would fix both.

**What surprised me.** How much the boring cases matter. The first time I ran the example order, "Assalam o alaikum bhai"
showed up as an unknown product. Real messages start with greetings, so the parser now skips them. The audit tools
found two problems I had not seen (badge contrast, a table you could not scroll by keyboard) on a page I thought was finished.
