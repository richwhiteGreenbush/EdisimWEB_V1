<?php
declare(strict_types=1);

/*
 * Seed the gallery with the worlds that ship inside Edusim itself.
 *
 * These ten are not student submissions -- they are the app's own prebuilt worlds,
 * exported to ordinary world files so that anyone can download one, open it through
 * More > Open a saved world, and start rearranging it. That is the whole
 * point of putting them here: a preset stops being something you visit and becomes
 * something you can take apart.
 *
 * Run it from anywhere:
 *
 *     php EdusimWorldDatabase/tools/seed-presets.php            # insert what is missing
 *     php EdusimWorldDatabase/tools/seed-presets.php --dry-run  # say what it would do
 *     php EdusimWorldDatabase/tools/seed-presets.php --force    # re-insert even if present
 *
 * It goes through the SAME lib functions a real submission does -- ewd_inspect_world_json,
 * ewd_store_world_file, ewd_insert_world -- so a seeded row is indistinguishable in shape
 * from one a student shared, and every count, checksum and tag is derived rather than
 * typed. The one exception is the screenshot: ewd_store_screenshot() requires
 * is_uploaded_file(), which is false by definition for a CLI script, so the encode step
 * is repeated here against a local file using the same ewd_resize_to_fit() and the same
 * size and quality constants.
 *
 * Idempotent by world_sha256. Re-running after regenerating one world file replaces just
 * that row; re-running after changing nothing does nothing at all.
 */

// A seeding script that answers to a URL is a seeding script somebody else can run.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../lib/config.php';
require __DIR__ . '/../lib/helpers.php';
require __DIR__ . '/../lib/db.php';
require __DIR__ . '/../lib/worldfile.php';
require __DIR__ . '/../lib/screenshot.php';

const SEED_CREATOR = 'Edusim';
const SEED_GROUP   = 'Built in';

/*
 * The world files live beside this script because nothing else generates them; the
 * screenshots do not, because docs/assets/screenshots already holds all ten at the exact
 * 1600x1000 the gallery wants and a second copy would only drift. The candidates below
 * cover both layouts this app runs in: a dev checkout (docs/ is a sibling of the app) and
 * the deployed site (docs/ IS the site root, with the app in a subdirectory under it).
 */
$SHOT_DIRS = [
    __DIR__ . '/../seed/shots',
    dirname(EWD_ROOT) . '/assets/screenshots',
    dirname(EWD_ROOT) . '/docs/assets/screenshots',
];

/*
 * Titles are the app's own labels. Descriptions say what is in the world and what to try
 * in it, because a gallery card with "The Park" and nothing else tells a student nothing
 * about whether to download it. Tags are the filter chips on the gallery, so they are
 * chosen to be worth clicking -- a tag only one world has is a dead end.
 */
$WORLDS = [
    'pavilion' => [
        'title' => 'The Grand Pavilion',
        'tags'  => 'starter, official, building, indoors',
        'description' =>
            "The world every new visitor lands in: a world's fair under a great glass dome, with Hazel the owl in the "
            . "middle of it. Round her stand ten glowing portals, one for each of the ten main worlds. Walk into one "
            . "and you are there. Each of those worlds has a portal behind you as you arrive that brings you back.\n\n"
            . "On the avenue outside, eight booths show what you can do in Edusim: build with shapes, place models, "
            . "paint, light, code, fly over it all, put on a 2D Stage, and save and share your work. The rocket at the "
            . "Builders' Yard is already programmed. Press its green arrow, then open the program and change it.",
    ],
    'park' => [
        'title' => 'The Park',
        'tags'  => 'outdoors, nature, official, starter',
        'description' =>
            "A great meadow with a pond and a pair of Canada geese, "
            . "a bandstand, a playground, a stone arch bridge, flower beds and the old bear dens, all laid "
            . "out the way a Victorian city park was: one path that loops all the way round, and something worth "
            . "walking to at every stop.\n\n"
            . "Two activity boards set coding challenges here — send the geese out for a paddle, and grow the "
            . "maple from a sapling. There is also a billboard hidden behind the nature centre. Find it and it "
            . "takes you somewhere else entirely.",
    ],
    'museum' => [
        'title' => 'The Museum',
        'tags'  => 'art, indoors, official, building',
        'description' =>
            "A museum under a glass dome, with a plaza out front. The paintings are generated in the style of six art "
            . "movements — De Stijl, Colour Field, Post-Impressionist, Ukiyo-e, Pointillist and Geometric "
            . "Abstraction — and each frame carries a plaque naming the movement, so the room teaches what it "
            . "is showing you.\n\n"
            . "The daylight is real: the dome is clear and the sun comes through. Try setting the mobile "
            . "turning, or making the glass crystals change colour.",
    ],
    'library' => [
        'title' => 'The Library',
        'tags'  => 'books, indoors, official, building',
        'description' =>
            "A public reading room under a painted, arched ceiling — stacks and stacks of books, Dewey Decimal "
            . "signs over the shelves, a card catalog nobody under thirty has ever had to use, and a globe "
            . "taller than you are.\n\n"
            . "Send the book cart along the shelves, or give the globe a spin. And go round the back of the "
            . "hall: there is a billboard behind it that is a door to another world.",
    ],
    'moon' => [
        'title' => 'The Moon',
        'tags'  => 'space, official, science, vehicles',
        'description' =>
            "An Apollo landing site, at real size. The lunar module stands about twenty feet tall, the rover is its "
            . "true ten feet long, and the flag and the footprints are where you would expect them.\n\n"
            . "The sky stays black at noon, because there is no air to scatter the light — and Earth hangs in "
            . "it, which is the detail most people get wrong. Take the buggy out for rock samples, or make the "
            . "Earth spin faster.",
    ],
    'mars' => [
        'title' => 'On Mars',
        'tags'  => 'space, official, science, building',
        'description' =>
            "A crewed outpost under a butterscotch sky. You walk in through a real airlock into the Habitation "
            . "Dome, where there is hydroponics growing under lights, life support, and a deck you can stand on "
            . "and look up through the glazing.\n\n"
            . "Outside there is a rover, a relay dish, a scout copter and dust devils crossing the plain. Send "
            . "the rover out on survey, or fly the copter.",
    ],
    'dinosaur' => [
        'title' => 'Dinosaur Island',
        'tags'  => 'dinosaurs, nature, official, science',
        'description' =>
            "The last days of the Cretaceous, at full size — and every animal here but one really did live alongside "
            . "the others (the Stegosaurus is a visitor from a much older time). The Tyrannosaurus is forty feet "
            . "from nose to tail and its hip is higher than a "
            . "grown-up's head, which is the sort of thing you only believe once you are standing next to it.\n\n"
            . "There is also a herd of Triceratops, a Quetzalcoatlus, a fossil dig with bones still in the trench, a "
            . "lagoon and a volcano smoking on the horizon. Set the Triceratops grazing, or put the "
            . "Quetzalcoatlus on patrol.",
    ],
    'voyage' => [
        'title' => 'Fantastic Voyage',
        'tags'  => 'biology, science, official, indoors',
        'description' =>
            "You have been shrunk. You have just come in along an artery — turn round and you can walk back into it, "
            . "because it is a real tube and not a picture of one. Now you are inside a chest, with ribs rising on "
            . "both sides to a spine overhead, in a hall of giant organs.\n\n"
            . "Many of them are cut open, the way a real anatomy hall shows you the outside and the inside at "
            . "once: one lung opened so you can see the airways branching inside it, an eye and an ear sliced "
            . "through, a kidney sliced to a pale rind over dark pyramids. The cell is clear, so you can look "
            . "straight in. The heart in the middle is already beating, with a red side and a blue side. "
            . "Each system has its own colour — sky blue for "
            . "breathing, crimson for blood, amber for digestion, violet for nerves — so you can tell from "
            . "across the hall which exhibits belong together.\n\n"
            . "Everything is enlarged many times over, and the placards tell you how big the real ones are. "
            . "Change the heartbeat, or launch the micro-sub.",
    ],
    'empty' => [
        'title' => 'My World',
        'tags'  => 'building, starter, official, empty',
        'description' =>
            "An open green field with nothing in it but five trees, three boards and a small stage — and that is the point. "
            . "Every other world is somewhere to visit; this one is somewhere to build, with an empty horizon "
            . "and no scenery to walk around while you work.\n\n"
            . "The three boards at the far side tell you what the place is for, walk you through building a "
            . "rocket out of stretchable shapes, and then walk you through programming it to fly. Start here if "
            . "you have never built anything in Edusim before.",
    ],
    'newyork' => [
        'title' => "1940's New York",
        'tags'  => 'city, history, official, vehicles',
        'description' =>
            "Broadway at Times Square in the summer of 1949, modelled from a colour photograph. Walk the street "
            . "between the cabs, look up at the BOND sign with its two stone colossi four storeys over the "
            . "roadway, and read the marquees — the films on them were really playing that year.\n\n"
            . "The yellow cab is built to be walked right up to: a one-piece body with a crowned hood and "
            . "pontoon fenders swept over the wheels, a split windscreen, whitewall tyres, a chrome grille and "
            . "the checkerboard on its doors. Around it, cast-iron bishop's crook lamp posts, a subway stair "
            . "with its green globes, a newsstand, striped shop awnings and carved stone cornices on every "
            . "building.\n\n"
            . "Two coding challenges: send the cab down Broadway and back, and fill the avenue with copies "
            . "of it.\n\n"
            . "In the app this world is a secret: the World Database does not list it, and the way in is to find "
            . "the billboard behind the Library and click it. Opening it here is the other way in.",
    ],
    'sea' => [
        'title' => 'Under the Sea',
        'tags'  => 'ocean, nature, official, animals',
        'description' =>
            "A tropical coral reef forty feet down. A wall of coral-covered rock "
            . "straight ahead and open white sand round to the left, with sunbeams coming down through a rippling "
            . "surface, marine snow drifting in the water and reef sharks cruising overhead.\n\n"
            . "Four animals are built to be walked up to and looked at closely: a Caribbean reef shark you "
            . "stand underneath and see the mouth of, a green moray gaping in its cave — it has no gill covers, "
            . "so that open mouth is it breathing — an octopus sprawled on the sand with its arms webbed and "
            . "its bar-pupilled eye, and sea stars on the sand you have to crouch to see. Around them: a giant "
            . "clam with its mantle out, sea fans, anemones full of clownfish, sponges, urchins and shoals of "
            . "reef fish through the whole water column.\n\n"
            . "Two coding challenges: send the shark on patrol, and make the octopus change colour.\n\n"
            . "Further round the trail there are turtles, a shipwreck and a blue whale. And there is a secret way "
            . "in: the billboard behind the Park's nature centre.",
    ],

    /*
     * The curriculum worlds. Order in this table is the order they are inserted, and it is
     * deliberate: PHP preserves insertion order for string keys, and the seeder walks the
     * array in order, so the gallery's ids come out in a stable, meaningful sequence rather
     * than in whatever order a directory listing happened to return. Re-running the seeder
     * therefore never reshuffles anything.
     */
    'egypt' => [
        'title' => 'Ancient Egypt',
        'tags'  => 'history, official, science, building',
        'description' =>
            "The Giza plateau — the Great Sphinx with Khafre's pyramid rising directly behind it, which is the "
            . "view everybody knows, plus Khufu and Menkaure, the granite valley temple, a field of mastaba "
            . "tombs and Khufu's buried cedar ship.\n\n"
            . "Everything is built at one consistent fifth of true size, because the Great Pyramid's base alone "
            . "is wider than the whole walkable world. What that keeps is every proportion you can compare: "
            . "Menkaure really is less than half the height of the other two, and the Sphinx really is as long "
            . "as Menkaure's base is wide. Every sign gives the real figure.\n\n"
            . "Look closely at three things. The obelisks are carved rather than printed: the glyphs are cut "
            . "INTO the granite in sunk relief, which is the technique Egypt used outdoors because raised "
            . "carving goes flat by noon — and the paint still survives down in the cuts, in the six mineral "
            . "colours an Egyptian workshop actually had. The Sphinx's flanks are ribbed in horizontal bands: "
            . "that is geology, not damage, where soft and hard limestone layers erode at different rates. And "
            . "every pyramid stands in a great apron of its own fallen casing.\n\n"
            . "Two coding challenges: raise the obelisk, and sail the ship of the sun.",
    ],
    'solar' => [
        'title' => 'Solar System Walk',
        'tags'  => 'space, science, official, starter',
        'description' =>
            "Walk from the Sun out past Neptune along a lit deck, with every planet, its moons, and a marker "
            . "giving the real distance from the Sun.\n\n"
            . "Size and distance are on two different scales here, and the signs say so — one scale cannot do "
            . "both, because at a scale where Jupiter is big enough to walk around, Neptune would be a hundred miles "
            . "away. What is faithful is the planets against EACH OTHER: standing Earth next to Jupiter is the "
            . "whole exhibit. Uranus is tipped on its side, Saturn's rings are a sheet of ice as thin as a house "
            . "is tall, and the asteroid belt is mostly empty, which is not what films show.\n\n"
            . "Two coding challenges: spin Jupiter, and send a comet in past the Sun and back out.",
    ],
    'watercycle' => [
        'title' => 'The Water Cycle',
        'tags'  => 'science, nature, official, starter',
        'description' =>
            "Evaporation, condensation, precipitation, collection and transpiration — as a loop you walk rather "
            . "than a poster you read. Five big labelled arrows mark the stages, and a gravel path joins them, so "
            . "following the water all the way round brings you back where you started.\n\n"
            . "There is a sea with vapour rising off it, a field of cumulus clouds whose bases are all at exactly "
            . "the same height (that height is where the air got cold enough), one dark cloud that is actually "
            . "raining, a snow-capped mountain feeding a stream, and a cutaway showing where the rain goes once "
            . "it soaks into the ground.\n\n"
            . "Two coding challenges: send a cloud across the sky, and make the rain fall.",
    ],
    'pompeii' => [
        'title' => 'Ancient Pompeii',
        'tags'  => 'history, official, building, science',
        'description' =>
            "AD 79, the day Vesuvius erupted — and the town is not a ruin. Every picture you have seen of Pompeii is broken "
            . "wall stumps in bright sunshine, but the point of the place is that it was an ordinary working "
            . "town on an ordinary afternoon. So the houses stand, the bar is stocked, and Vesuvius is going up "
            . "behind them.\n\n"
            . "Walk the paved street and look down: the ruts worn into the basalt by cart wheels, and the raised "
            . "stepping stones across the road with gaps exactly an axle wide, because the street doubled as the "
            . "drain. There is a forum, the oldest stone amphitheatre anywhere, painted walls, and — at the "
            . "last stop, in a quiet walled garden — the plaster casts.\n\n"
            . "Two coding challenges: raise the ash column, and send a cart up the street.",
    ],
    'davinci' => [
        'title' => "Da Vinci's Studio",
        'tags'  => 'history, science, official, building',
        'description' =>
            "The workshop yard, with the machines built full size straight out of the notebooks: the "
            . "bat-framed ornithopter, the aerial screw, the spring-driven cart, the war engines, and the "
            . "drawings on their easels.\n\n"
            . "Most of these never worked, and the signs say so — the flying machines could not have lifted, and "
            . "the aerial screw would simply have spun the whole machine the other way, which is exactly why a "
            . "real helicopter needs a tail rotor. Being wrong in interesting ways for a very long time is how "
            . "engineering actually proceeds. The cart is the exception: a replica was built in 2004 and it drove.\n\n"
            . "Look at the open notebooks — the writing runs backwards, because Leonardo was left-handed.\n\n"
            . "Then look at the cart's big horizontal gear. It has real teeth, and there are iron pegs set "
            . "between some of them and empty holes where the others would go: that is the program. Change which "
            . "pegs are in and the cart drives a different path, which is why it gets called the first robot. "
            . "The aerial screw is one continuous linen helix wound round its mast, and the ornithopter's wings "
            . "are membrane stretched between finger bones, scalloped at the trailing edge exactly like a bat's "
            . "— Leonardo studied bats because a membrane wing is something a person could actually build.\n\n"
            . "Two coding challenges: turn the aerial screw, and drive the cart.",
    ],
    'ellis' => [
        'title' => 'Ellis Island',
        'tags'  => 'history, official, building, starter',
        'description' =>
            "New York harbour in 1907 — the busiest year the station ever had, when 1,004,756 people came "
            . "through. The Main Building with its copper domes, a steamship at the pier, Liberty across the "
            . "water, and the baggage heaped on the dock.\n\n"
            . "It is deliberately not grand. First and second class were inspected in their cabins and walked "
            . "straight off at Manhattan; only steerage came here, to a queue, a numbered tag pinned to your "
            . "coat, and a doctor who looked you over for a few seconds. Read the manifest board and the "
            . "line-inspection sign — and look at Liberty's feet, where the broken chain is. Almost nobody "
            . "sees it, because you cannot from the ground: she is stepping out of a broken shackle, and the "
            . "statue marks the end of slavery as much as independence.\n\n"
            . "By the doctor's desk there is a board showing the chalk letters — E for eyes, H for heart, X for "
            . "suspected mental illness. A letter chalked on your coat meant you were pulled aside for a second "
            . "look. About two in a hundred were sent back.\n\n"
            . "Two coding challenges: bring the ship alongside, and make Liberty answer its signal.",
    ],
    'capitol' => [
        'title' => 'The U.S. Capitol',
        'tags'  => 'history, official, building, starter',
        'description' =>
            "The West Front seen from the Mall: the cast-iron dome with the Statue of Freedom on top, the two "
            . "chamber wings, the great flight of inauguration steps, a reflecting pool, and the Washington "
            . "Monument off to one side.\n\n"
            . "Three things worth finding. The dome is markedly taller than it is wide, which is what separates "
            . "it from every state house that copied it. The Washington Monument changes colour about a quarter of "
            . "the way up, because building stopped for 23 years and the marble never matched. And the Statue of "
            . "Freedom wears a feathered helmet rather than a liberty cap, because Jefferson Davis objected to "
            . "the cap — she was cast by Philip Reid, who was himself enslaved.\n\n"
            . "Two coding challenges: raise the dome, and send a statue on tour.",
    ],
    'reef' => [
        'title' => 'Great Barrier Reef',
        'tags'  => 'ocean, nature, animals, science, official',
        'description' =>
            "Twenty-five feet down on the outer reef, with sunbeams coming through the surface and the whole "
            . "water column full of life: a green sea turtle, a manta ray fifteen feet across, a potato cod, "
            . "reef sharks overhead, and staghorn thickets building the reef itself.\n\n"
            . "One section is bone white, and it is not a different species. Coral is an animal that farms algae "
            . "inside itself; when the water gets too warm it expels them and turns white. It is starving at "
            . "that point, not dead — it can come back if the water cools fast enough. Much of it did not in "
            . "2016 and 2017. The healthy reef and the bleached reef are placed side by side on purpose.\n\n"
            . "Two coding challenges: fly the manta past the reef, and bleach a coral then bring it back.",
    ],
    'delta' => [
        'title' => 'Delta River Boat',
        'tags'  => 'history, nature, official, vehicles',
        'description' =>
            "A sternwheel packet at a Mississippi landing about 1870, at golden hour. The boat is the world — "
            . "130 feet of it, with open galleries of turned posts and fretwork, tall forward chimneys, and a "
            . "paddle wheel as tall as two decks.\n\n"
            . "On the near bank is a cypress swamp: trees with hugely flared bases, their strange 'knees' standing up "
            . "out of the ground around them, and Spanish moss hanging off the branches — which is neither "
            . "Spanish nor a moss, but an air plant related to the pineapple.\n\n"
            . "The cotton bales on the levee are what the boat came for, and the sign does not skip what that "
            . "trade was built on. Samuel Clemens piloted boats like this one before he was a writer, and took "
            . "his pen name from the leadsman's call for twelve feet of water.\n\n"
            . "Two coding challenges: cast off downriver, and pole the pirogue across.",
    ],
    'colosseum' => [
        'title' => 'The Colosseum',
        'tags'  => 'history, official, building, starter',
        'description' =>
            "Rome, with the Flavian Amphitheatre at a third of full size — the real one is 615ft by 510ft and "
            . "would not fit inside the world. Four storeys of arcades, eighty arches round the ground floor, "
            . "and the arena floor gone so you can see the tunnels underneath.\n\n"
            . "Two thirds of the outer wall is missing, and not because of a war: earthquakes brought down the "
            . "south side and then Rome quarried the rest for a thousand years. The stone went into palaces, "
            . "bridges and St Peter's. Look for the holes all over the surviving wall — that is where iron "
            . "cramps were levered out.\n\n"
            . "The Arch of Constantine stands beside it, and most of the carving on it is older than the arch: "
            . "roundels lifted from a monument of Hadrian's, panels from Marcus Aurelius, faces recut to look "
            . "like Constantine.\n\n"
            . "Two coding challenges: march a gladiator round the yard, and make two of them work together "
            . "using say and when-an-object-says.",
    ],
    'machupicchu' => [
        'title' => 'Machu Picchu',
        'tags'  => 'history, nature, official, animals',
        'description' =>
            "The Inca citadel on its ridge at 7,970 feet, with cloud still lying in the valley and Huayna "
            . "Picchu standing behind it. Houses, temples, stairs, fountains and the farming terraces — nearly "
            . "all of it at true size, because an Inca house is a house.\n\n"
            . "The masonry is the thing to go and look at closely. Every block was cut to fit the ones already "
            . "laid, so no two are the same shape, and there is no mortar anywhere — a knife blade will not go "
            . "into the joints. The walls lean inward and every door and window is a trapezoid, wider at the "
            . "bottom. All of it is earthquake engineering, and it works: what the Spanish built in the region "
            . "afterwards has fallen down twice since.\n\n"
            . "The terraces are not just flat ground either. Each one is layered rock, gravel, sand and topsoil "
            . "carried up from the valley, draining six feet of annual rain through the mountain instead of "
            . "letting it wash the mountain away.\n\n"
            . "Two coding challenges: walk a llama up the terraces, and make the Intihuatana pulse.",
    ],
    'tajmahal' => [
        'title' => 'The Taj Mahal',
        'tags'  => 'history, official, building, art',
        'description' =>
            "Agra at first light, seen from just inside the great gate with the canal running away to the "
            . "plinth. That view is the design of the whole complex: from outside, the gate hides the building "
            . "completely, and you walk through the arch and the whole thing appears at once, framed and "
            . "reflected.\n\n"
            . "Three things worth finding. The plan is not a square — it is a square with the corners cut off, "
            . "and every one of those eight faces carries an arch. The four minarets lean about two degrees "
            . "outward on purpose, so an earthquake would drop them away from the tomb rather than onto it. And "
            . "the building on the east is not a mosque and never was: jawab means \"answer\", and it exists "
            . "only so the view has the same thing on both sides.\n\n"
            . "Shah Jahan built it for Mumtaz Mahal, who died in 1631. It took twenty-two years. He was deposed "
            . "by his own son and spent his last eight years imprisoned in the fort downriver, where he could "
            . "see it.\n\n"
            . "Two coding challenges: straighten a minaret, and send a cypress down the canal.",
    ],
    'redsquare' => [
        'title' => 'Red Square',
        'tags'  => 'history, official, building, winter',
        'description' =>
            "Moscow under snow: St Basil's at the south end, the Kremlin wall and Lenin's tomb down one side, "
            . "GUM down the other, and the State History Museum closing the north.\n\n"
            . "St Basil's is nine churches on one foundation — eight chapels arranged as an eight-pointed star "
            . "around a ninth — and no two of its domes are alike. Spirals, chevrons, facets, in green, red, "
            . "blue and gold. None of that colour is original: the cathedral stood white with gold domes for a "
            . "hundred years, and nobody is certain why it was painted.\n\n"
            . "The Kremlin wall's battlements are swallowtails, a two-pronged M, and that is an import — the "
            . "Milanese architects who built it in the 1490s brought the shape from northern Italy. The ruby "
            . "star on the Spasskaya Tower went up in 1937 where a double-headed imperial eagle had been; it is "
            . "real glass, lit from inside, and it turns in the wind.\n\n"
            . "Two coding challenges: raise the cathedral out of the snow, and run a parade past the tomb.",
    ],
    'london' => [
        'title' => 'Big Ben & Westminster',
        'tags'  => 'landmarks, history, official, outdoors, machines',
        'description' =>
            "The Elizabeth Tower seen from the south bank of the Thames — the view every photograph of it "
            . "is taken from — with the Palace of Westminster running away to the left and the bridge "
            . "crossing the river to the right.\n\n"
            . "Almost all the modelling is in the tower. The four clock dials carry their real Roman "
            . "numerals (this clock uses IV, not the IIII most clock faces use) and the Latin line that "
            . "runs under each one: DOMINE SALVAM FAC REGINAM NOSTRAM VICTORIAM PRIMAM. Above them is the "
            . "open belfry with the great bell in it, and above that the iron roof and the steep gilded spire, with "
            . "the Ayrton Light between them — lit, on the real building, whenever Parliament is sitting.\n\n"
            . "BIG BEN IS THE BELL. The name belongs to the 13.7-tonne hour bell inside the belfry, not to "
            . "the tower, which was simply the Clock Tower until 2012. That bell cracked within weeks of "
            . "being hung in 1859; rather than recast it they turned it slightly, fitted a lighter hammer "
            . "and left the crack, which is why its note has been slightly off ever since.\n\n"
            . "A Routemaster drives back and forth over the bridge — click it and choose Program to see how "
            . "it is done. It is two glides and two right-angle turns, repeated twice, which is exactly enough "
            . "to close a rectangle. Shown at about half size; the real tower is 316 feet.",
    ],

    'warren' => [
        'title' => "A Rabbit's Den",
        'tags'  => 'nature, animals, science, official, outdoors',
        'description' =>
            "A rabbit warren dug into a chalk bank, with the bank cut open so you can see what is normally "
            . "underground. Everything is at about four times life size — a real rabbit is sixteen inches "
            . "nose to tail, and at that size you could neither walk round one nor see any of it.\n\n"
            . "The rabbits are the point. Look at where the eyes are: high up and far round the SIDES of "
            . "the head, so a rabbit sees nearly all the way round itself without turning. The blind spot "
            . "is directly in front of its nose, which is why the whiskers are as wide as the body — that "
            . "is how it judges whether a gap is big enough in the dark. The hind foot is long and lies "
            . "FLAT along the ground rather than standing on toes, and the white tail is a signal flag: "
            . "flashed while running, it tells every other rabbit in the field to bolt. One adult is "
            . "sitting up alert, two are down low with their ears laid back, and two kits are out by a burrow "
            . "mouth — young rabbits have ears that are still too short for their heads.\n\n"
            . "In the cut bank you can follow the runs: the wide ones are corridors, the narrow blind ones "
            . "are bolt holes that stop just under the turf so a rabbit can burst out of the ground "
            . "anywhere at all. Low down is the nesting chamber, lined with grass and with fur the doe "
            . "pulls from her own chest.\n\n"
            . "A butterfly flies a slow circuit over the meadow; its program is four glides and four turns.",
    ],

    'cologne' => [
        'title' => 'Cologne Cathedral',
        'tags'  => 'landmarks, history, official, outdoors, indoors',
        'description' =>
            "The Cathedral of St Peter, seen across the Domplatte from the west — the only view that shows "
            . "both spires at once.\n\n"
            . "LOOK THROUGH THE SPIRES. They are openwork: a lattice of carved stone ribs with nothing "
            . "filling the gaps between them, so you can see sky straight through. That is engineering, not "
            . "decoration — a solid stone spire this tall would be far too heavy for the tower under it and "
            . "would catch the wind like a sail. When they were finished in 1880 they were the tallest "
            . "structures on earth.\n\n"
            . "It took 632 years. The foundation stone went down in 1248; work stopped around 1560 with the "
            . "choir finished and the south tower a stump with a medieval crane still standing on it — and "
            . "that crane stayed there, visible over the city, for nearly three hundred years. Building "
            . "restarted in 1842 from the original drawings, which had survived, and finished in 1880.\n\n"
            . "The stone is almost black, and that is the sandstone reacting with rain and air rather than "
            . "dirt: cleaning it does not last, because the dark crust simply reforms. So the restoration "
            . "never really ends — masons work their way round the building replacing what has decayed, and "
            . "by the time they reach the end they start again. The tower crane on the north side turns "
            . "slowly all day, which is as true to this building as the spires are.\n\n"
            . "Shown at a size that fits the world; the real cathedral is 515 feet tall and 474 feet long.",
    ],

    'whimsy' => [
        'title' => 'Whimsical World',
        'tags'  => 'coding, programming, official, outdoors, beginner',
        'description' =>
            "A candy-coloured meadow with a working carousel at the end of a path of stepping stones. "
            . "Everything here is a programming challenge, and the carousel is already turning when you "
            . "arrive — so the first thing you see in this world is a program running.\n\n"
            . "FIVE BOARDS, five challenges, and each one names the exact blocks to snap together:\n\n"
            . "1. Fly the balloon — lift the hot-air balloon off the ground with `move up by`.\n"
            . "2. Walk the wind-up toy in a square — `repeat 4` around a `glide` and a `rotate 90`, which "
            . "is the one program every student should write once. Four sides, and 360 divided by four "
            . "is the turn.\n"
            . "3. Grow the toadstool — `changeSize` inside a loop, so a mushroom house swells and "
            . "shrinks.\n"
            . "4. Make the flower change colour — `changeColor` with a `wait` between, which is how you "
            . "make anything in Edusim blink.\n"
            . "5. Speed up the carousel — open the program that is ALREADY RUNNING and change one number. "
            . "Changing something that works is a different skill from writing something from nothing, "
            . "and it is the easier one to start with.\n\n"
            . "One thing worth knowing before you write your own: a `forever` loop yields once per pass on "
            . "top of the block inside it, so `forever { rotate 10 }` turns about five degrees a frame, not "
            . "ten. Measure it rather than working it out — that is what the carousel is for.\n\n"
            . "Nothing here is fragile. Click any object, choose Program, and change a number.",
    ],

    'station' => [
        'title' => 'Space Station Survival',
        'tags'  => 'space, science, building, official, engineering',
        'description' =>
            "A construction deck in low Mars orbit. The planet fills the sky ahead of you — 340 feet of it "
            . "at about 780 feet away — and the station is being assembled around you out of modules, "
            . "trusses, solar arrays and radiators.\n\n"
            . "THIS WORLD IS A BUILD YARD. Five marked bays are painted on the deck, each with a colour and "
            . "a number, and each with a board beside it setting out what to construct there out of "
            . "shapes from the Build button:\n\n"
            . "1. HABITAT (blue) — a habitation module: a long cylinder, two domed end caps, a colour band "
            . "and a window pushed right through the wall.\n"
            . "2. POWER (amber) — a solar array wing, and the challenge is getting both blankets level. "
            . "The green handle lifts a piece off the ground; nothing else can.\n"
            . "3. DOCK (purple) — a docking node: a hub with a port on every side. Walk round the real one "
            . "in the middle of the station and count them first.\n"
            . "4. LAB (green) — a greenhouse lab, which is where the food comes from.\n"
            . "5. STORE (red) — your own supply lander, with no worked example anywhere in the world.\n\n"
            . "THE COLOURS ARE THE INSTRUCTIONS. Every cargo pod, crate and deck bay carries the same five "
            . "colours, so you can tell at a glance what belongs where — and the hardware itself is white "
            . "for a reason a placard explains: white reflects sunlight, and in vacuum there is no air to "
            . "carry heat away, so a dark station would cook.\n\n"
            . "Mars turns slowly the whole time you are there. Its program is one `forever` around one "
            . "`rotate`, and you can open it and speed it up like anything else.",
    ],

    'cell' => [
        'title' => 'Inside an Animal Cell',
        'tags'  => 'science, biology, official, indoors',
        'description' =>
            "You have been shrunk about six million times and you are standing in the cytoplasm of a single "
            . "animal cell. The whole cell would be about a fifth the width of a human hair.\n\n"
            . "FIVE ORGANELLES are built as walk-around models, and they are the five you get asked about. "
            . "The NUCLEUS is cut open so you can walk up to the opening and look inside at the nucleolus and "
            . "the loose threads of chromatin — not neat X-shaped chromosomes, because those only exist while "
            . "a cell is dividing. Gold rings dotted over its surface are the nuclear pores. A MITOCHONDRION "
            . "lies open lengthwise so the folded cristae are visible, which is the whole reason it "
            . "can release as much energy as it does. The ROUGH ER runs right up against the nucleus, because "
            . "the two are genuinely joined; every blue bead on its sheets is a ribosome, and that is the only "
            . "thing that makes it rough. The GOLGI BODY is a curved stack of sacs with vesicles pinching off "
            . "the rim. And a section of the CELL MEMBRANE is built the way it is drawn — two rows of "
            . "phospholipid heads with their tails meeting in the middle, channel proteins through it, "
            . "cholesterol wedged between.\n\n"
            . "Almost everything is at ONE consistent scale, so the sizes are comparable and every label "
            . "states the real measurement in micrometres. The free ribosomes are the deliberate exception "
            . "and their label says so: at true scale they would be three inches across.\n\n"
            . "Two coding challenges are waiting. Send a transport vesicle from the Golgi across to the "
            . "membrane — the actual route a finished protein takes — and make the mitochondrion pulse, "
            . "which is closer to what they really do than a static bean suggests.",
    ],

    'twister' => [
        'title' => 'Inside a Twister',
        'tags'  => 'science, weather, official, outdoors, machines',
        'description' =>
            "An EF4 tornado crossing open wheat country, with the supercell it came out of hanging overhead "
            . "and the farm that was in its path still standing — mostly.\n\n"
            . "THE FUNNEL IS TURNING, and it is turning because of an ordinary Edusim program running on it: "
            . "click it, choose Program, and you will find `forever { rotate }` with a number you can change. "
            . "You can see the rotation because the column is corrugated into helical ribs wound at different "
            . "rates on each layer, with two sub-vortices spiralling up the outside and a ring of debris going "
            . "round the base. A smooth grey cone would look identical however fast it spun.\n\n"
            . "Walk the damage. The farmhouse kept one gable end, its chimney and a window, and lost its roof "
            . "and the wall that faced the storm; the barn is leaning but up; the silo is dented; a line of "
            . "power poles is snapped at one end and untouched at the other, which is how you read the width "
            . "of the damage path. The chart by the trucks is the Enhanced Fujita scale — nobody measures a "
            . "tornado's wind directly, so the wreckage IS the measurement. A Doppler on Wheels is parked "
            . "facing the storm, which is the one instrument that reads the spin from a mile away.\n\n"
            . "Two challenges: speed the twister up (or reverse it — real tornadoes in this hemisphere almost "
            . "all turn the same way), and make a plank of debris climb and tumble.",
    ],

    'constellations' => [
        'title' => 'The Constellations',
        'tags'  => 'space, science, official, outdoors, coding',
        'description' =>
            "A dark observing field on a winter night, with eight constellations on walk-up boards "
            . "— and four of them overhead too, in the same arrangement, because "
            . "both come out of one table of real positions, magnitudes and colours.\n\n"
            . "THE BOARDS ARE NOT POSTERS. Each one carries its constellation as real glowing stars "
            . "standing an inch off the panel, sized by how bright the star actually is and coloured "
            . "by how hot it actually is: Betelgeuse orange, Rigel blue-white, Aldebaran amber. Read "
            . "Orion on the board, then look up and find the same three belt stars in the sky.\n\n"
            . "TURN ROUND. You arrive facing SOUTH, which is where the winter constellations are — "
            . "so the pole is behind you. Polaris is hanging over the entrance with an iron sighting "
            . "tube aimed straight at it, and the tube's angle is a number worth knowing: the height "
            . "of the pole star above your horizon IS your latitude. The two pointer stars in the Big "
            . "Dipper really do line up on it.\n\n"
            . "The sky is ONE SEASON, on purpose. Scorpius and Cygnus are on their boards but not "
            . "overhead, because a summer constellation is up in the daytime in winter — a placard "
            . "explains it and the turning star wheel is the tool that answers \"what is up tonight\". "
            . "A row of seven glowing globes shows the whole spectral sequence, O to M, hottest to "
            . "coolest, with a real star named for each.\n\n"
            . "THREE THINGS ARE ALREADY MOVING and all three are ordinary Edusim programs you can "
            . "open: the brass armillary sphere straight ahead as you arrive, the star wheel "
            . "going round a year, and a meteor crossing the sky every few seconds. Speed the sphere "
            . "up and watch a day go past; shorten the meteor's wait and you have a shower.",
    ],

    'observatory' => [
        'title' => 'Telescope Observatory',
        'tags'  => 'science, space, official, machines, building',
        'description' =>
            "A working observatory on a dry hilltop at dusk, modelled from photographs. The shutter "
            . "is open, the telescope is tracking, and you can walk in through the door and stand "
            . "under it.\n\n"
            . "THE DOME AND THE TELESCOPE TURN TOGETHER, and that is the whole idea of the world. "
            . "They are two separate objects running the same program — `forever { rotate 0.05 }` — "
            . "so the open slit stays in front of the tube instead of drifting off it, which is what "
            . "a dome is actually FOR. Open the dome's program, change 0.05 to 3, and watch the slit "
            . "run away and leave the telescope staring at the inside of the roof.\n\n"
            . "The instrument is a 36-inch reflector on an equatorial fork: a concrete pier, a "
            . "four-foot toothed drive wheel that turns once a day against the sky's own turn, "
            . "counterweights, and an OPEN truss tube — a big telescope is a skeleton, because a "
            . "closed tube traps warm air in the light path. Look up the open end and the four thin "
            . "vanes across the top ring are holding the secondary mirror, facing back down at the "
            . "big one. Nobody looks through it: the light goes to a cooled camera, and the astronomer "
            . "sits at the desk inside reading the two screens.\n\n"
            . "Outside there is a second student dome, a radio dish sweeping the sky, an all-sky "
            . "cloud camera, a weather station, and a wooden Dobsonian on the lawn — the cheap kind "
            . "anybody can own, which is the point of it being there. Placards cover why domes sit "
            . "on dry hills, why the vents are open hours before dark, why some telescopes go up "
            . "into space, and how a 36-inch mirror gathers about seventeen thousand times as much light as "
            . "your eye.\n\n"
            . "Look up when you come out. Orion is ahead of you, at exactly the bearing the "
            . "telescope is pointed — and the screen inside says the target is M42, the nebula in "
            . "its sword.",
    ],

    'bugs' => [
        'title' => "A Bug's Life",
        'tags'  => 'nature, animals, science, official, starter, building',
        'description' =>
            "An ant colony, and you are the size of an ant. A blade of grass is a fifty-foot tower, a pebble "
            . "is a boulder and a breadcrumb is something you would need help to carry.\n\n"
            . "This one is a workshop as well as a place to look at. A trail loops round the ant hill, with "
            . "FIVE BUILDING challenges and FIVE CODING challenges along it — build a worker ant, raise a "
            . "grain store, lean a ladder up to a fallen leaf, bridge the water drop, and invent a bug of "
            . "your own; and run a forager's round trip, send an ant down the scent trail, get the ladybird "
            . "off the leaf, make one ant signal another, and carry a crumb home. The ground in front of "
            . "each board is left empty on purpose, because that is where your own pieces land.\n\n"
            . "At stop 2 the soil is cut open to show a section through the nest: the nursery near the top "
            . "where the sun warms it, the seed store in the middle, the queen deep down, and the rubbish "
            . "heap kept well away from the food. There is no leader anywhere in it. An ant that finds food "
            . "walks home laying a scent trail; a shorter route gets walked more often, so it gets stronger "
            . "faster, and the colony ends up on the best path without a single ant ever comparing two "
            . "routes.\n\n"
            . "By Ladybird Leaf there is a herd of aphids being farmed for honeydew — real agriculture, "
            . "fifty million years older than ours.",
    ],
    'seattle' => [
        'title' => 'Seattle Center',
        'tags'  => 'history, science, official, building, starter',
        'description' =>
            "The 74 acres the 1962 World's Fair left behind, with the three things everybody goes for: the "
            . "Space Needle, the International Fountain and the Monorail.\n\n"
            . "You arrive at the south end looking straight up the campus axis — the fountain dead ahead, the "
            . "Needle rising behind it. Nothing is full size and it could not be: the real campus is 1,800 feet "
            . "across with a 605-foot tower in it. The Needle is built at one quarter, the fountain at one third "
            . "and the science centre's arches at about two fifths, and every sign gives the real figure.\n\n"
            . "Three things to look closely at. The Space Needle is painted as it is today, but the placard "
            . "names the four colours the fair used and they are worth knowing: Astronaut White for the core, "
            . "Orbital Olive for the legs, Re-entry Red for the halo and Galaxy Gold for the roof — which went "
            . "back to gold for the fiftieth anniversary and stayed. The Monorail is still running the trains "
            . "Alweg built for the fair, and it arrives already moving, because it has a program on it that you "
            . "can open and change. And Frank Gehry's MoPOP next door is clad in 21,000 shingles of gold, "
            . "silver, purple, red and blue, with the monorail running straight through the middle of it.\n\n"
            . "Three coding challenges, all at the Pacific Science Center: make the planets orbit, drive the "
            . "Mars rover in a square, and launch the sounding rocket.",
    ],
    'robots' => [
        'title' => 'Robot Challenge World',
        'tags'  => 'coding, science, official, starter',
        'description' =>
            "Five programmable robots standing on painted test pads, one challenge each, and each one "
            . "harder than the last.\n\n"
            . "Walk round the arena and the challenges get harder as you go. Blip, on pad 1, is three blocks "
            . "in a row and no loop at all. Spark spins on the spot — one block inside a `forever`. Turbo "
            . "drives the square painted on its pad, which is where you meet nested loops and the idea that "
            . "360 divided by the number of sides gives you the turn. Hopper patrols a course and hops at "
            . "every corner, mixing motion and control in one program. And Echo, on pad 5, is "
            . "the only challenge that needs two robots: it waits for a signal, and you have to give Hopper "
            . "next door something to say.\n\n"
            . "The paint on each pad is the path that pad's program actually traces, so each robot starts on "
            . "a corner of its own course and a program that comes back to the wrong place is something you "
            . "can see rather than something you have to remember.\n\n"
            . "One program is already running when you arrive — on the spiral ball run by the gears — because "
            . "the easiest way to learn a program is to open one somebody else wrote and change a number. "
            . "Each robot is about six and a half feet tall, roughly twelve times the size of the real "
            . "classroom robot it is built after, and the placard by pad 1 says so.",
    ],
    'greenbush' => [
        'title' => 'Greenbush Science Center',
        'tags'  => 'science, coding, building, official, starter',
        'description' =>
            "The education service center in Girard, Kansas \u{2014} the building Edusim itself is made in \u{2014} "
            . "modelled from a photograph of its front elevation, with the exhibit hall behind the door "
            . "built out as somewhere you can actually walk.\n\n"
            . "You arrive in the parking lot with the whole frontage in view: the brick tower with the "
            . "globe on it, the curved entry canopy, the twin green barrel vaults, the long wing and the "
            . "gable end with its arched window. The doorway under the canopy is a real opening \u{2014} "
            . "walk straight through it.\n\n"
            . "Inside are eleven exhibits: a plasma globe, a Van de Graaff generator, a Foucault "
            . "pendulum with a ring of pegs to knock over, Newton's cradle, a lab bench with microscopes "
            . "and glassware, a wall-sized periodic table, a demonstration wind turbine, an orrery, a DNA "
            . "helix, an animal cell and a robot arm. Five robots stand along the back wall. Four more "
            . "exhibits stand out on the front terrace: an armillary sphere, a sounding rocket, a Mars "
            . "rover and a chart table.\n\n"
            . "Three coding challenges, all pointed at exhibits: turn the wind turbine, set the planets "
            . "going, and drive a robot out of the bay. Everything in the hall can be clicked and "
            . "programmed, including the robots.\n\n"
            . "The building is at about two thirds of the real one's 220 feet of frontage, because the "
            . "world is only 390 feet across and you have to be able to stand back far enough to see all "
            . "of it. The placard by the path says so.",
    ],
    'midway' => [
        'title' => "Newton's Midway",
        'creator' => 'Isaac Newton',
        'tags'  => 'science, physics, math, coding, official',
        'description' =>
            "A fairground on a bright afternoon where every ride is a working physics model, and all of "
            . "it runs in block code. In this lab one foot of the world is one metre, so you are a "
            . "five-metre giant and a forty-metre cannon shot fits in one view.\n\n"
            . "Six stations cover high school mechanics. Ride the Drop Tower on Earth, Mars and the Moon. "
            . "Fire the Big Cannon at two angles and see the arcs drawn in the air. Time three carts down "
            . "the Test Track and find what F = ma does to them. Watch energy move between height, motion "
            . "and heat behind Coaster Hill. Change the crash at the Bumper Cars and add up the momentum. "
            . "Then time the swinging boat and work out why the swing ride's chains lean.\n\n"
            . "Click a ride, press Program, change a number in a green block, predict, and measure. Three "
            . "activities have you build a program from an empty page with the new Math blocks. A printable "
            . "student lesson guide and a teacher lesson card are further down this page.",
    ],

    'standonearth' => [
        'title' => 'Stand on the Earth',
        'creator' => 'Galileo Galilei',
        'tags'  => 'space, science, coding, official',
        'description' =>
            "You are standing on the North Pole of a globe, and you can walk on it: the ground curves away "
            . "at your feet, half lit and half in night, with the time printed on it for every part of the world. "
            . "Eight moons stand round you and turning on the spot shows you every phase of the Moon at once, "
            . "lit by the Sun and not painted on, while a ninth goes round them.\n\n"
            . "Down at the foot of the globe a tilted Earth orbits a lamp with its axis pointing the same way "
            . "all year, which is what makes the seasons, and a sky bowl draws the Sun's path over Girard, "
            . "Kansas for June, March and December. An Earth and Moon laid out to true scale show how far apart "
            . "they really are.\n\n"
            . "The coding is all in blocks: speed up the month, stop the Moon turning and see what happens, "
            . "work out the noon Sun and the hours of daylight for your own town, and write a calendar that runs "
            . "the whole year. A printable student lesson guide and a teacher lesson card are further down this page.",
    ],

    'atomhall' => [
        'title' => 'Atom Hall',
        'creator' => 'Dmitri Mendeleev',
        'tags'  => 'science, coding, building, official',
        'description' =>
            "The periodic table, built as a city you can walk through. Every element is a tower, its "
            . "numbers on a shopfront at street level, and its height is a measurement: you arrive at "
            . "helium, the smallest atom, and the city climbs away from you toward francium, the largest.\n\n"
            . "Click the green arrow on one button and the whole skyline changes shape, sinking and rising "
            . "until height means electronegativity and fluorine stands tallest. The two trends run in "
            . "opposite directions, and that is something you can only really see from inside them.\n\n"
            . "South of the city, walk around water, ammonia, methane, carbon dioxide, ethanol, benzene and "
            . "caffeine, and into a salt crystal with one half packed at true ionic sizes and the other "
            . "opened up so you can stand in the lattice.\n\n"
            . "Then the coding, all in blocks: a tank of particles run by one temperature. Change the number "
            . "on the thermostat and watch a crystal shake, melt, and fly apart, read the rule that turns "
            . "temperature into speed, try another substance, and write your own heater. A printable student "
            . "lesson guide and a teacher lesson card are further down this page.",
    ],

    'smallchange' => [
        'title' => 'Small Change',
        'tags'  => 'finance, math, coding, building, official',
        'description' =>
            "You are the size of a quarter, standing on a kitchen table covered in the paperwork of a "
            . "first job. A dollar bill is a rug, a ruler is a sixty-foot tower, and $100 in quarters "
            . "stands 138 feet tall.\n\n"
            . "Six stations teach high school personal finance, and every exhibit is a live model running "
            . "block code. Click one, press Program, change a number and watch what happens. Work out "
            . "your take-home pay from a pay stub. Add up subscriptions on a receipt that keeps growing. "
            . "Race two sprouts that start ten years apart against the ruler. Change the payment on a card "
            . "balance and see the debt balloon shrink, or at $10 a month, refuse to. Flip the insurance "
            . "switch before an accident empties a rainy-day jar. Then watch pencils draw what one company "
            . "and twenty companies do over forty years, on graph paper the size of a building.\n\n"
            . "Two activities start from an empty program, and three build challenges turn a budget and a "
            . "savings goal into models of your own. Every rate is a classroom example, not a prediction or "
            . "advice. A printable student card and teacher lesson plan are further down this page.",
    ],

    'jsbasics' => [
        // Retitled from "JavaScript Basics" when text coding replaced JavaScript. `slug`
        // keeps the old one, so the world is UPDATED in place under the id every link uses.
        'title' => 'Python-Style Coding Basics',
        'slug'  => 'javascript-basics',
        'tags'  => 'coding, python-style, text-coding, official, starter',
        'description' =>
            "A bright little campus where every machine is running code you can read \u{2014} "
            . "walk up to anything, press Program, pick Basic Beginner, and the program that drives "
            . "it is right there, written in Python-style text.\n\n"
            . "The Code Beacon anchors the world: a lighthouse whose lamp is a separate object "
            . "running two lines, forever and rotate 2 degrees. The tower stands still, the light "
            . "sweeps, and the placard in front of it tells you exactly which lines make that happen "
            . "\u{2014} change the 2 and the beam changes speed.\n\n"
            . "Five lessons line the path, easy first, each taught by a working machine beside a "
            . "board showing its code in real editor colours. Lesson 1: one line, one action "
            . "\u{2014} type rotate 90 degrees on a toy letter block. Lesson 2: forever keeps going, "
            . "demonstrated by a golden screw that never stops turning. Lesson 3: repeat counts "
            . "\u{2014} drive the lime robot round its painted square. Lesson 4: wait makes rhythm, "
            . "kept by a mood stone that has been breathing colour all day. Lesson 5: objects can "
            . "talk \u{2014} meet Ping and Pong, two robots who have been in polite conversation "
            . "since the world was built, with their code shown at Basic Pro.\n\n"
            . "Blocks, Basic Beginner and Basic Pro are three views of the same program, so you can "
            . "switch back and forth any time and nothing is lost. The browser panel by the spawn "
            . "opens the coding guide.",
    ],
    'volcano' => [
        'title' => 'Volcanoes & Rocks',
        'tags'  => 'science, coding, official, starter',
        'description' =>
            "A stratovolcano with a quarter cut out of it, so you can see the half a mountain "
            . "normally hides.\n\n"
            . "From outside a volcano is a hill. The cut face on this one shows the magma chamber it is "
            . "fed from, the conduit running up to the crater, the dikes prising the rock apart, the sill "
            . "spreading along a bedding plane \u{2014} and the alternating beds of lava and ash that are "
            . "why it is called a STRATOvolcano. Every bed is one eruption. Count them.\n\n"
            . "It is still erupting: a lava lake in the crater, a fountain playing above it, five flows "
            . "running down the flanks and two sheets of ropy pahoehoe out on the plain that you can walk "
            . "right up to. Steam vents, a scoria apron and a colonnade of basalt columns fill in the rest "
            . "of the field.\n\n"
            . "The other half of the world is the rock cycle: twelve specimens big enough to walk around, "
            . "grouped by class on colour-coded plinths \u{2014} crimson for igneous, amber for sedimentary, "
            . "violet for metamorphic \u{2014} and laid out along the path in the order the cycle runs. Each "
            . "one is built around the single feature that identifies it: basalt's columns, obsidian's "
            . "glassy fracture, pumice's gas holes, granite's three minerals, sandstone's beds, an ammonite "
            . "in the limestone, shale splitting into sheets, the rounded river pebbles in a conglomerate, "
            . "folded banding in gneiss, veins in marble, slate's cleavage and the mica sparkle in schist. "
            . "A wall chart at the last stop draws how they turn into one another.\n\n"
            . "Three coding challenges: send a lava flow down the mountain, cycle a rock through the three "
            . "classes, and make the ash plume breathe.",
    ],
    'chalk' => [
        'title'   => 'Simon in the Land of Chalk Drawings',
        'creator' => 'Simon',
        'tags'    => 'art, drawing, chalk, coding, imagination, official',
        'description' =>
            "Climb over the fence and you are in the land where Simon's chalk drawings come "
            . "alive. Everything here was drawn first \u{2014} the wobbly house with its curl of "
            . "smoke, the lollipop trees in colours trees don't come in, the sun with a face, the "
            . "scribble birds \u{2014} and every one of them wears its chalk lines still.\n\n"
            . "Two drawings are drawing RIGHT NOW. Simon's puppy lays down a pink chalk circle on "
            . "the meadow and then trots it all day, and his rocket flies a loop in the sky, "
            . "drawing its own six-colour rainbow ring under itself and then riding it \u{2014} "
            . "watch for the boy in the porthole. Both run marker-block programs you can open, "
            . "read and change; the kite is swaying on a program too.\n\n"
            . "Then the land invites you to draw back. The easel and the DRAW IT board show the "
            . "trick: press Build, then Draw, paint "
            . "something bright, press Done \u{2014} and your flat drawing puffs up into a 3D "
            . "thing standing in the grass, exactly the way everything else here arrived. Give it "
            . "the marker blocks and it draws too.\n\n"
            . "Two activities: teach the puppy to draw a square instead of its circle, and drive "
            . "the chalk train in a giant loop. Walk under the rainbow before you leave.",
    ],
    'neighborhood' => [
        'title'   => 'The Neighborhood',
        'creator' => 'Fred Rogers',
        'tags'    => 'community, town, coding, vehicles, buildings, official',
        'description' =>
            "It's a beautiful day in this neighborhood \u{2014} a mid-century American model "
            . "town you walk into down its own Main Street. The trolley is already running, "
            . "scooting forward and backward along the rails set into the road, and a green "
            . "sedan is driving itself around the block: up Main, along Orchard, down Oak and "
            . "home again, corner after corner, all day.\n\n"
            . "Every building is open for looking: a music shop, a bakery, a book shop and a "
            . "toy store with their awnings out and their windows glowing; painted clapboard "
            . "houses behind picket fences; the four-storey red block whose every window burns "
            . "warm yellow; the brick school, the trolley works with its arched windows and "
            . "smokestack, and the Town Hall clock tower that closes the whole street. A barn, "
            . "a tractor, a tourist-court motel and a little white chapel hold the edges of "
            . "town, and the bare rock hill rises behind everything.\n\n"
            . "Two challenge boards teach the town's own tricks: send the SPEEDY DELIVERY van "
            . "up the street and back with glide and say, then program the blue sedan at the "
            . "Elm Street corner to drive all the way around its block \u{2014} two glides, two "
            . "right turns, repeated twice. Every car, and the trolley itself, opens up when "
            . "you click it. Won't you be my neighbor?",
    ],
    'butterfly' => [
        'title'   => 'The Butterfly Garden',
        'tags'    => 'nature, animals, insects, plants, science, coding, building, official',
        'description' =>
            "A nectar garden twelve times life size, with thirty butterflies flying through "
            . "it. At this scale a monarch is nearly four feet across, so you can stand on "
            . "the path and read the black veins and the white spots in its wing as it goes "
            . "past \u{2014} and watch it flutter, because a butterfly beats its wings about "
            . "nine times a second, slowly enough to see every stroke.\n\n"
            . "Five species are on the wing and every one of them flies differently. A "
            . "monarch is a strong purposeful flier; a Blue Morpho bounces, a few slow flaps "
            . "and then a long glide, which is what makes its blue flash on and off; a zebra "
            . "longwing drifts. Each one is a different animal above and below: a morpho is "
            . "brilliant blue on top and a dead brown leaf underneath, and a Peacock is four "
            . "staring eyespots opened and near-black shut. Some are settled on the flowers "
            . "with their wings opening and closing, and three are down at the puddling pool "
            . "drinking from wet gravel, which is a real thing butterflies do.\n\n"
            . "The walk down the west side is a monarch's life cycle, station by station: the "
            . "ribbed egg laid under a milkweed leaf, the banded caterpillar that eats nothing "
            . "else and grows two thousand times heavier in a fortnight, the jade chrysalis "
            . "with its crown of gold, the butterfly hanging out of the split case with its "
            . "wings still crumpled, and the full-grown adult. They are NOT all at the same "
            . "scale and the board at the head of the walk says so \u{2014} an egg is 1.2mm "
            . "and the butterfly is 100mm, so each station is blown up to a size you can see "
            . "and each placard says how big the real thing is. Then find the milkweed patch, "
            . "where all of it actually happens at the garden's own size.\n\n"
            . "Five challenge boards. Three coding: change the route of a monarch that is "
            . "already flying one, grow a caterpillar with the size blocks, and make a "
            . "butterfly draw its own flight path with the marker. Two building: build a "
            . "butterfly out of primitives \u{2014} four wings, not two, and knobs on the "
            . "feelers \u{2014} and then build a flower for it to land on.",
    ],
    'sunflower' => [
        'title'   => 'Sunflower',
        'tags'    => 'nature, animals, plants, coding, building, official',
        'description' =>
            "A Kansas sunflower field in September, forty times life size \u{2014} and you are a "
            . "deer mouse four inches long, walking through it. The stalks go up fifty feet over "
            . "your head, a flower head is wider than you are long, and one sunflower seed is the "
            . "size of a loaf of bread.\n\n"
            . "A worn path runs the length of the field, from the edge where you arrive to the nest "
            . "dug into the bank at the far end. Mice really do wear runways like that between "
            . "their food and their door, and four other mice are working this one right now \u{2014} "
            . "already running programs you can open and read. Watch one long enough and you will "
            . "see it pick a seed up at the fallen head and put it down at the burrow.\n\n"
            . "The bank beside the burrow mouth is cut open so you can see inside: the run going "
            . "down, the ball of shredded grass with three pups asleep in it, the seed store, and "
            . "the bolt tunnel that stops just under the surface for going out the other way in a "
            . "hurry.\n\n"
            . "Five boards down the path. Three coding: send a mouse to fetch a seed, make a young "
            . "sunflower track the sun west all day and turn back east overnight, and lay a scent "
            . "trail home with the marker blocks. Two building: build a sunflower of your own, and "
            . "build a seed store with a door a mouse can actually get through.\n\n"
            . "Look into a seed head before you go. Every seed sits 137.5 degrees round from the "
            . "one before it \u{2014} the golden angle \u{2014} which is why the spirals always come "
            . "out as Fibonacci numbers.",
    ],
    'wonderland' => [
        'title'   => 'Alice in Wonderland',
        'creator' => 'Lewis Carroll',
        'tags'    => 'story, reading, characters, coding, imagination, official',
        'description' =>
            "Alice is waving hello, and everyone else is exactly as you left them in the book. "
            . "The White Rabbit stands by the path in his pinstriped waistcoat, holding up his "
            . "pocket watch and announcing that he is late \u{2014} the burrow he is late FOR is "
            . "the dark hole under the mound behind him, with a tiny door ajar at its mouth and a "
            . "DRINK ME bottle waiting on a glass table beside it.\n\n"
            . "The mad tea party is fully laid: a long cloth crowded with teapots, a leaning "
            . "tower of cups and a two-tier cake stand, mismatched heart-backed chairs, and the "
            . "Mad Hatter behind it in his green 10/6 top hat, teacup raised. Up in the twisted "
            . "tree opposite, the Cheshire Cat lounges along a branch, striped rose and violet, "
            . "grinning ear to ear \u{2014} and fading in and out on a program you can open and "
            . "read. At the far end of the garden, card soldiers with halberds guard the "
            . "Queen's rose bushes, where the white roses are half painted red, bucket and "
            . "brush still at the scene of the crime.\n\n"
            . "Two activities: give the White Rabbit legs (a forever loop that runs him in a "
            . "circle), and write the Cheshire Cat's vanishing act yourself with set-opacity "
            . "blocks. The giant teacup is already spinning \u{2014} open its program and "
            . "change the number.",
    ],
    'christmas' => [
        'title' => 'A Cabin Christmas',
        'creator' => 'Santa Claus',
        'tags'  => 'holiday, christmas, winter, coding, official',
        'description' =>
            "Christmas Eve in a log cabin in the snowy woods. A fire crackles in the fieldstone "
            . "fireplace under four stockings, the tree is full of lights, red and gold baubles and "
            . "pinecones, and a toy train is already running round the presents underneath it.\n\n"
            . "Step out of the front door into the twilight: snow is falling, the eaves are hung with "
            . "coloured lights and icicles, a lantern path leads past a snowman and a sleigh full of "
            . "presents, and the French doors at the back open onto a snowy deck under a full Moon.\n\n"
            . "Two activities in block code: speed up the train without knocking it off its track, "
            . "and teach the snowman to dance. The star on top of the tree is spinning too \u{2014} "
            . "click it and change the number.",
    ],
    'halloflight' => [
        'title' => 'The Hall of Light',
        'creator' => 'Ibn al-Haytham',
        'tags'  => 'science, physics, math, coding, official',
        'description' =>
            "Geometric optics in a roofless hall of warm stone, where every beam of light is a program "
            . "drawing its own path. Six light benches stand round the hall like giant ray diagrams: a "
            . "mirror, a periscope, a tank of water, a light pipe, a prism and a lens.\n\n"
            . "Click a beam, press Program and change a number. Turn the laser and predict where the dot "
            . "lands; change the water's n and watch the bend vanish or grow; split white light into six "
            . "colours, each with its own n; move a lens's focus. At the light pipe, Snell's law runs out of "
            . "answers past the critical angle, and fixing that with two if blocks is how a fibre optic "
            . "cable works.\n\n"
            . "All in block code, with the Math blocks. Two activities: program an empty periscope from "
            . "nothing, and fix the beam that has no answer. A printable student lesson guide and a teacher "
            . "lesson card are further down this page.",
    ],
    'laboratory' => [
        'title' => 'The Laboratory',
        'creator' => 'Marie Curie',
        'tags'  => 'science, chemistry, physics, coding, official',
        'description' =>
            "A bright, colourful school science laboratory you can walk into: island benches with sinks and gas "
            . "taps, shelves of coloured bottles, a periodic table, a fume hood, a safety shower and a "
            . "demonstration bench at the front.\n\n"
            . "Chemistry on one side: a Bunsen burner over a tripod, a rack of test tubes in indicator colours, a "
            . "titration dripping into its flask and a hot plate stirring a beaker. Physics on the other: a "
            . "centrifuge that spins up with its lid shut, an electromagnet holding paper clips, a spring and "
            . "masses for Hooke's law, a ripple tank making interference patterns, an air track, and an "
            . "oscilloscope drawing a sine wave. The bench tools are shown bigger than life so they can be seen.\n\n"
            . "Two coding activities by the benches: spin the centrifuge, and make the test tubes flash the colours of an "
            . "indicator. Every piece of equipment is also in the Model Database, to place in any world.",
    ],
    'microbitlab' => [
        'title'   => 'micro:bit Lab',
        'slug'    => 'microbit-lab',
        'creator' => 'Ada Lovelace',
        'tags'    => 'microbit, coding, science, physics, engineering, official',
        'description' =>
            "Two projects for a real BBC micro:bit, in an outdoor engineering yard. Plug the board in and press "
            . "the micro:bit button at the bottom right of the screen, or open the on-screen micro:bit if you have "
            . "no board.\n\n"
            . "Tilt Rover: tilt the micro:bit to steer a robot round a painted figure-eight. Button A puts its "
            . "marker down and button B lifts it, so you can drive your initials onto the pad. Then write a "
            . "program that drives a square by itself, and compare the two.\n\n"
            . "Shake Table: shake the micro:bit and a table of three model buildings shakes with it, while a "
            . "seismograph pen writes the record. Give one building a base isolator and watch it move half as "
            . "far. All in block code. A printable student lesson guide and a teacher lesson card are further "
            . "down this page.",
    ],
];

// ---------------------------------------------------------------------------

$argvFlags = array_slice($argv, 1);
$dryRun = in_array('--dry-run', $argvFlags, true);
$force  = in_array('--force', $argvFlags, true);

/*
 * --only=key,key restricts the run to named worlds.
 *
 * This exists because deduplication is on `world_sha256` and there is NO update path --
 * every route through this script ends in an insert. So any edit that changes a world
 * file's bytes makes it look brand new, and a full re-run quietly adds a second copy of a
 * world that is already published. That is not hypothetical: repointing the in-world
 * browser panels rewrote one URL inside nine already-seeded worlds, and the very next
 * dry run offered to insert all nine again.
 *
 * The safe habit is therefore to name what you are adding rather than to run the whole
 * table and trust the hash to sort it out. `--force` is the opposite of a fix here: it
 * skips the hash check, so it inserts the duplicate rather than preventing it.
 */
$only = null;
foreach ($argvFlags as $flag) {
    if (str_starts_with($flag, '--only=')) {
        $only = array_values(array_filter(array_map('trim', explode(',', substr($flag, 7)))));
    }
}
if ($only !== null) {
    $unknown = array_diff($only, array_keys($WORLDS));
    if ($unknown) {
        fwrite(STDERR, 'Unknown world key(s): ' . implode(', ', $unknown) . PHP_EOL);
        exit(1);
    }
}

function say(string $msg): void
{
    fwrite(STDOUT, $msg . PHP_EOL);
}

/**
 * The tail of ewd_store_screenshot(), against a path on disk instead of an upload.
 * Same constants, same encoder, same naming, so a seeded screenshot is byte-for-byte the
 * kind of file the share form produces.
 *
 * @return array{path: string, thumb: string, width: int, height: int}
 */
function seed_store_shot(string $file, string $slug): array
{
    $src = @imagecreatefromstring((string)file_get_contents($file));
    if ($src === false) {
        throw new RuntimeException("Could not read screenshot: $file");
    }
    try {
        ewd_ensure_dirs();
        $stem  = $slug . '-' . bin2hex(random_bytes(6));
        $name  = $stem . '.jpg';
        $thumb = $stem . '-thumb.jpg';

        $main = ewd_resize_to_fit($src, EWD_SHOT_MAX_W, EWD_SHOT_MAX_H);
        if (!imagejpeg($main, EWD_SHOT_DIR . '/' . $name, EWD_JPEG_QUALITY)) {
            imagedestroy($main);
            throw new RuntimeException('Could not write ' . EWD_SHOT_DIR . '/' . $name);
        }
        $out = ['path' => $name, 'thumb' => $thumb, 'width' => imagesx($main), 'height' => imagesy($main)];

        $thumbImg = ewd_resize_to_fit($main, EWD_THUMB_MAX_W, EWD_THUMB_MAX_H);
        if (!imagejpeg($thumbImg, EWD_SHOT_DIR . '/' . $thumb, EWD_JPEG_QUALITY)) {
            $out['thumb'] = '';
        }
        imagedestroy($thumbImg);
        imagedestroy($main);

        @chmod(EWD_SHOT_DIR . '/' . $name, 0644);
        if ($out['thumb'] !== '') {
            @chmod(EWD_SHOT_DIR . '/' . $out['thumb'], 0644);
        }
        return $out;
    } finally {
        imagedestroy($src);
    }
}

function find_shot(array $dirs, string $key): ?string
{
    foreach ($dirs as $dir) {
        $p = $dir . '/world_' . $key . '.jpg';
        if (is_file($p)) {
            return $p;
        }
    }
    return null;
}

$seedDir = __DIR__ . '/../seed/worlds';
$inserted = $skipped = $replaced = $failed = 0;

foreach ($WORLDS as $key => $meta) {
    if ($only !== null && !in_array($key, $only, true)) {
        continue;
    }
    $jsonPath = $seedDir . '/' . $key . '.json';
    if (!is_file($jsonPath)) {
        say("SKIP  $key — no world file at $jsonPath");
        $failed++;
        continue;
    }
    $shotPath = find_shot($SHOT_DIRS, $key);
    if ($shotPath === null) {
        say("SKIP  $key — no screenshot world_$key.jpg in any of: " . implode(', ', $SHOT_DIRS));
        $failed++;
        continue;
    }

    $raw = (string)file_get_contents($jsonPath);
    $info = ewd_inspect_world_json($raw);
    if (!$info['ok']) {
        say("FAIL  $key — {$info['error']}");
        $failed++;
        continue;
    }

    $sha = hash('sha256', $raw);
    $existing = ewd_find_world_by_hash($sha);
    if ($existing && !$force) {
        say(sprintf('SAME  %-9s already in the gallery as #%d (%s)', $key, $existing['id'], $existing['slug']));
        $skipped++;
        continue;
    }

    if ($dryRun) {
        say(sprintf(
            'WOULD %-9s %-18s %3d records, %-9s %s',
            $key, $meta['title'], $info['records'], $info['theme'], basename($shotPath)
        ));
        continue;
    }

    /*
     * UPDATE IN PLACE when this world is already in the gallery under its own slug.
     *
     * This is the important path, and the one the script did not have. Dedup is on the
     * world file's sha256, and a re-export changes that hash EVERY time -- toRecord()
     * stamps a fresh uuid and Date.now() on every record -- so `$existing` is null for a
     * regenerated world however unchanged it looks. Left to itself the script therefore
     * inserts a second copy of the same world, and the old delete-then-insert branch below
     * minted a NEW id even when it did match.
     *
     * A new id is not cosmetic. The marketing page carries twenty-two hard-coded
     * `?world=<id>` links, "Open this world in Edusim" is an id, and every link anyone has
     * ever shared is an id. Re-seeding must not renumber them.
     *
     * So: look the world up by the slug its title produces, which is stable across
     * re-exports, and overwrite its contents while keeping `id`, `slug` and `created_at`.
     */
    // `slug` in a world's entry pins it, so a world can be retitled and still be updated in place.
    $bySlug = ewd_find_world_by_slug($meta['slug'] ?? ewd_slugify($meta['title']));
    if ($bySlug) {
        $slug  = (string)$bySlug['slug'];
        $world = ewd_store_world_file($raw, $slug);
        $shot  = seed_store_shot($shotPath, $slug);

        ewd_update_world((int)$bySlug['id'], [
            'title'        => $meta['title'],
            'creator'      => $meta['creator'] ?? SEED_CREATOR,
            'group_name'   => SEED_GROUP,
            'description'  => $meta['description'],
            'theme'        => $info['theme'],
            'record_count' => $info['records'],
            'kinds_json'   => json_encode($info['kinds'], JSON_THROW_ON_ERROR),
            'world_path'   => $world['path'],
            'world_bytes'  => $world['bytes'],
            'world_sha256' => $world['sha256'],
            'shot_path'    => $shot['path'],
            'shot_thumb_path' => $shot['thumb'],
            'shot_width'   => $shot['width'],
            'shot_height'  => $shot['height'],
            'updated_at'   => ewd_now(),
        ], ewd_parse_tags($meta['tags']));

        say(sprintf(
            'UPD   %-9s #%-3d %-18s %3d records, %-9s %s',
            $key, (int)$bySlug['id'], $slug, $info['records'], $info['theme'], ewd_bytes($world['bytes'])
        ));
        $replaced++;
        continue;
    }

    $slug  = ewd_unique_slug($meta['slug'] ?? ewd_slugify($meta['title']));
    $world = ewd_store_world_file($raw, $slug);
    $shot  = seed_store_shot($shotPath, $slug);
    $now   = ewd_now();

    $id = ewd_insert_world([
        'slug'         => $slug,
        'title'        => $meta['title'],
        // A world can name its own author -- "Simon in the Land of Chalk Drawings" is
        // credited to Simon, because of course it is.
        'creator'      => $meta['creator'] ?? SEED_CREATOR,
        'group_name'   => SEED_GROUP,
        'description'  => $meta['description'],
        'theme'        => $info['theme'],
        'record_count' => $info['records'],
        'kinds_json'   => json_encode($info['kinds'], JSON_THROW_ON_ERROR),
        'world_path'   => $world['path'],
        'world_bytes'  => $world['bytes'],
        'world_sha256' => $world['sha256'],
        'shot_path'    => $shot['path'],
        'shot_thumb_path' => $shot['thumb'],
        'shot_width'   => $shot['width'],
        'shot_height'  => $shot['height'],
        // Published outright, whatever EWD_REQUIRE_APPROVAL says. These are the app's own
        // worlds; there is nobody for them to be waiting on.
        'status'       => 'published',
        // No management key: nothing here should be deletable by whoever holds a link.
        // password_hash of random bytes is a key that provably does not exist.
        'manage_key_hash'   => password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT),
        'submitter_ip_hash' => '',
        'created_at'   => $now,
        'updated_at'   => $now,
    ], ewd_parse_tags($meta['tags']));

    say(sprintf(
        'OK    %-9s #%-3d %-18s %3d records, %-9s %s',
        $key, $id, $slug, $info['records'], $info['theme'], ewd_bytes($world['bytes'])
    ));
    $inserted++;
}

say('');
say(sprintf(
    '%s: %d inserted, %d replaced, %d already present, %d failed.',
    $dryRun ? 'Dry run' : 'Done', $inserted, $replaced, $skipped, $failed
));
exit($failed > 0 ? 1 : 0);
