import { withMenuWords } from '../MenuWords.js';
import { blockBoard } from './BlockBoard.js';
import { trailMap, trailStop, trailPath } from './TrailProps.js';
import * as Midway from './MidwayProps.js';
import * as Optics from './OpticsProps.js';
import * as Atom from './AtomProps.js';
import * as EarthSky from './EarthSkyProps.js';
import * as Common from './CommonProps.js';
import { LAB_EQUIPMENT } from './LabEquipmentProps.js';
import { LAB_BUILDING } from './LabBuildingProps.js';
import { BODY_PLACE } from './body/index.js';
import { ROBOT_ARENA } from './robots/index.js';
import { PAVILION } from './pavilion/index.js';
import * as Museum from './MuseumProps.js';
import { HALLS } from './halls/index.js';
import * as Library from './LibraryProps.js';
import * as Moon from './MoonProps.js';
import * as Mars from './MarsProps.js';
import * as Space from './space/index.js';
import * as Dino from './DinoProps.js';
import { tyrannosaurus } from './dino/tyrannosaurus.js';
import { triceratops } from './dino/triceratops.js';
import { ankylosaurus } from './dino/ankylosaurus.js';
import { edmontosaurus } from './dino/edmontosaurus.js';
import { pachycephalosaurus } from './dino/pachycephalosaurus.js';
import { quetzalcoatlus } from './dino/quetzalcoatlus.js';
import { alamosaurus } from './dino/alamosaurus.js';
import { dinoNest, dinoHatchling } from './dino/nest.js';
import * as Jungle from './dino/plants.js';
import * as Island from './dino/island.js';
import * as Dig from './dino/dig.js';
import * as Park from './ParkProps.js';
import * as Body from './BodyProps.js';
import * as City from './CityProps.js';
import * as Sea from './SeaProps.js';
import * as Egypt from './EgyptProps.js';
import * as Solar from './SolarProps.js';
import * as Water from './WaterProps.js';
import * as Pompeii from './PompeiiProps.js';
import * as Vinci from './VinciProps.js';
import * as Ellis from './EllisProps.js';
import * as Capitol from './CapitolProps.js';
import * as Barrier from './BarrierProps.js';
import * as Delta from './DeltaProps.js';
import * as Rome from './RomeProps.js';
import * as Andes from './AndesProps.js';
import * as Taj from './TajProps.js';
import * as Moscow from './MoscowProps.js';
import * as Bug from './BugProps.js';
import * as Cell from './CellProps.js';
import * as Storm from './StormProps.js';
import * as London from './LondonProps.js';
import * as Warren from './WarrenProps.js';
import * as Cologne from './CologneProps.js';
import * as Whimsy from './WhimsyProps.js';
import * as Station from './StationProps.js';
import * as Sky from './SkyProps.js';
import * as Observatory from './ObservatoryProps.js';
import * as Seattle from './SeattleProps.js';
import * as Robot from './RobotProps.js';
import * as Greenbush from './GreenbushProps.js';
import * as Volcano from './VolcanoProps.js';
import * as JsBasics from './JsBasicsProps.js';
import * as Chalk from './ChalkProps.js';
import * as Wonder from './WonderProps.js';
import * as Neighborhood from './NeighborhoodProps.js';
import * as Sunflower from './SunflowerProps.js';
import * as Butterfly from './ButterflyProps.js';
import * as Turkle from './TurkleProps.js';
import * as Money from './MoneyProps.js';
import * as Xmas from './ChristmasProps.js';
import * as Microbit from './MicrobitProps.js';
import { applyWind, WIND_PROPS } from '../Wind.js';

// The name -> builder table that a `preset-prop` record is rehydrated through.
//
// These keys are PERSISTED: a record saved to IndexedDB (or exported to a .json world
// file) stores only its prop name, its options and its transform, and rebuilds the
// geometry from scratch on every load -- the same philosophy as light orbs and
// balloons. So renaming a key here silently breaks every already-saved world that
// uses it; add a new key instead.
export const PROP_BUILDERS = {
  // Shared
  // How a student finds their way round any world: src/trail/ and worlds/kit.js.
  'trail-map': trailMap,
  'trail-stop': trailStop,
  'trail-path': trailPath,
  'info-placard': Common.infoPlacard,
  'wall-placard': Common.wallPlacard,
  'standing-sign': Common.standingSign,
  bench: Common.bench,
  'lamp-post': Common.lampPost,
  planter: Common.planter,
  'shade-tree': Common.shadeTree,
  'activity-board': Common.activityBoard,
  'welcome-board': Common.welcomeBoard,
  'tutorial-board': Common.tutorialBoard,
  'browser-kiosk': Common.browserKiosk,
  'world-portal': Common.worldPortal,

  // Museum
  'museum-hall': Museum.museumHall,
  'museum-pedestal': Museum.museumPedestal,
  'sculpture-knot': Museum.sculptureKnot,
  'sculpture-figure': Museum.sculptureFigure,
  'sculpture-bust': Museum.sculptureBust,
  'sculpture-crystals': Museum.sculptureCrystals,
  'sculpture-mobile': Museum.sculptureMobile,
  'sculpture-rings': Museum.sculptureRings,
  'framed-painting': Museum.framedPainting,
  'velvet-rope': Museum.velvetRope,

  // Library
  'library-hall': Library.libraryHall,
  bookshelf: Library.bookshelf,
  'reading-table': Library.readingTable,
  'circulation-desk': Library.circulationDesk,
  'card-catalog': Library.cardCatalog,
  'dewey-sign': Library.deweySign,
  'library-globe': Library.libraryGlobe,
  'book-cart': Library.bookCart,
  'book-drop': Library.bookDrop,
  'story-rug': Library.storyRug,

  // Moon
  'lunar-rover': Moon.lunarRover,
  'lunar-module': Moon.lunarModule,
  'lunar-flag': Moon.lunarFlag,
  'alsep-station': Moon.alsepStation,
  'moon-crater': Moon.moonCrater,
  'moon-rocks': Moon.moonRocks,
  'bootprint-trail': Moon.bootprintTrail,
  'earth-in-sky': Moon.earthInSky,
  'moon-habitat': Moon.moonHabitat,
  // NOT 'solar-array', and the rename is the fix rather than the bug. This table had
  // THREE keys declared twice -- 'solar-array', 'rain-curtain' and 'flag-pole' -- and an
  // object literal keeps the LAST one silently, so Moon.solarArray was unreachable and the
  // Moon and Mars layouts were both rendering the space station's 40ft truss where a 7ft
  // lunar panel belongs. The bare key is left pointing where it already pointed, because a
  // PROP_BUILDERS key is persisted inside every saved and published world that uses it;
  // the shadowed builder gets a NEW key instead and its own layouts are moved onto it.
  // Add-only, exactly as the rest of this table's keys are.
  'lunar-solar-array': Moon.solarArray,
  'lunar-plaque': Moon.lunarPlaque,

  // Mars
  'habitation-dome': Mars.habitationDome,
  'hydroponic-rack': Mars.hydroponicRack,
  'bunk-pod': Mars.bunkPod,
  'life-support-rack': Mars.lifeSupportRack,
  'command-console': Mars.commandConsole,
  'greenhouse-tunnel': Mars.greenhouseTunnel,
  'ice-drill-rig': Mars.iceDrillRig,
  'comms-relay': Mars.commsRelay,
  'mars-lander': Mars.marsLander,
  'weather-mast': Mars.weatherMast,
  'mars-rover': Mars.marsRover,
  'mars-helicopter': Mars.marsHelicopter,
  'rover-tracks': Mars.roverTracks,
  'dust-devil': Mars.dustDevil,
  'phobos-in-sky': Mars.phobosInSky,
  'distant-mountain': Mars.distantMountain,
  'mars-crater': Mars.marsCrater,
  'mars-rocks': Mars.marsRocks,

  // Dinosaur Island
  tyrannosaurus,
  triceratops,
  ankylosaurus,
  edmontosaurus,
  pachycephalosaurus,
  quetzalcoatlus,
  'dino-nest': dinoNest,
  'tree-fern': Jungle.treeFern,
  cycad: Jungle.cycad,
  'ginkgo-tree': Jungle.ginkgoTree,
  'araucaria-tree': Jungle.araucariaTree,
  'horsetail-patch': Jungle.horsetailPatch,
  'fern-patch': Jungle.fernPatch,
  'magnolia-shrub': Jungle.magnoliaShrub,
  'field-camp': Dig.fieldCamp,
  'fossil-dig': Dig.fossilDig,
  boardwalk: Dig.boardwalk,
  'dino-tracks': Dig.dinoTracks,
  'jungle-rocks': Island.jungleRocks,
  'volcanic-smoke': Dino.volcanicSmoke,

  // Fantastic Voyage (human body)
  'organ-plinth': Body.organPlinth,
  'lungs-model': Body.lungsModel,
  'stomach-model': Body.stomachModel,
  'liver-model': Body.liverModel,
  'kidney-model': Body.kidneyModel,
  'heart-model': Body.heartModel,
  'brain-model': Body.brainModel,
  'intestine-coil': Body.intestineCoil,
  'alveoli-cluster': Body.alveoliCluster,
  'villi-patch': Body.villiPatch,
  'blood-cells': Body.bloodCells,
  'cell-model': Body.cellModel,
  'dna-helix': Body.dnaHelix,
  'neuron-model': Body.neuronModel,
  'rib-cage-arch': Body.ribCageArch,
  'artery-tunnel': Body.arteryTunnel,
  'micro-sub': Body.microSub,
  'anatomy-chart': Body.anatomyChart,

  // Park
  'park-gate': Park.parkGate,
  'nature-centre': Park.natureCentre,
  'map-kiosk': Park.mapKiosk,
  bandstand: Park.bandstand,
  'park-pavilion': Park.parkPavilion,
  'park-pond': Park.parkPond,
  'pond-geese': Park.pondGeese,
  'canada-goose': Park.canadaGoose,
  'stone-fountain': Park.stoneFountain,
  'stone-arch-bridge': Park.stoneArchBridge,
  'stone-steps': Park.stoneSteps,
  'bear-dens': Park.bearDens,
  'puddingstone-outcrop': Park.puddingstoneOutcrop,
  playground: Park.playground,
  'ball-field': Park.ballField,
  'picnic-set': Park.picnicSet,
  'path-stones': Park.pathStones,
  'trail-sign': Park.trailSign,
  'drinking-fountain': Park.drinkingFountain,
  'flower-bed': Park.flowerBed,
  wildflowers: Park.wildflowers,
  'conifer-tree': Park.coniferTree,
  'flowering-tree': Park.floweringTree,

  // 1940's New York
  'city-street': City.cityStreet,
  'city-building': City.cityBuilding,
  'broadway-theatre': City.broadwayTheatre,
  'bond-building': City.bondBuilding,
  'theatre-front': City.theatreFront,
  'storefront-row': City.storefrontRow,
  'bishop-crook-lamp': City.bishopCrookLamp,
  'taxi-cab': City.taxiCab,
  'sedan-car': City.sedanCar,
  'city-bus': City.cityBus,
  'traffic-signal': City.trafficSignal,
  'street-sign': City.streetSign,
  'fire-hydrant': City.fireHydrant,
  newsstand: City.newsstand,
  'subway-entrance': City.subwayEntrance,
  'wall-sign': City.wallSign,

  // Under the Sea
  'reef-shark': Sea.reefShark,
  'moray-eel': Sea.morayEel,
  octopus: Sea.octopus,
  starfish: Sea.starfish,
  'coral-bommie': Sea.coralBommie,
  'reef-cave': Sea.reefCave,
  'coral-garden': Sea.coralGarden,
  'brain-coral': Sea.brainCoral,
  'sea-fan': Sea.seaFan,
  'sea-anemone': Sea.seaAnemone,
  'tube-sponge': Sea.tubeSponge,
  'giant-clam': Sea.giantClam,
  'sea-urchin': Sea.seaUrchin,
  'sea-cucumber': Sea.seaCucumber,
  'seagrass-patch': Sea.seagrassPatch,
  'reef-fish-school': Sea.reefFishSchool,
  'clownfish-school': Sea.clownfishSchool,
  'water-surface': Sea.waterSurface,
  'light-shafts': Sea.lightShafts,
  'bubble-column': Sea.bubbleColumn,
  'marine-snow': Sea.marineSnow,

  // Ancient Egypt
  'great-sphinx': Egypt.greatSphinx,
  'giza-pyramid': Egypt.gizaPyramid,
  'valley-temple': Egypt.valleyTemple,
  obelisk: Egypt.obelisk,
  stela: Egypt.stela,
  mastaba: Egypt.mastaba,
  'date-palm': Egypt.datePalm,
  'sand-drift': Egypt.sandDrift,
  'solar-barque': Egypt.solarBarque,
  'cartouche-plaque': Egypt.cartouchePlaque,

  // Solar System Walkthrough
  'sun-model': Solar.sunModel,
  'planet-model': Solar.planetModel,
  'orbit-walk': Solar.orbitWalk,
  'distance-marker': Solar.distanceMarker,
  'asteroid-belt': Solar.asteroidBelt,
  comet: Solar.comet,

  // The Water Cycle
  'cumulus-cloud': Water.cumulusCloud,
  // NOT 'rain-curtain' -- see the note on 'lunar-solar-array'. Storm.rainCurtain won that
  // key, so the Water Cycle world was drawing the twister's rain: it asks for
  // { radius, count } and the winner takes { width }, so both were quietly ignored.
  'water-rain-curtain': Water.rainCurtain,
  'vapour-column': Water.vapourColumn,
  'water-body': Water.waterBody,
  'mountain-peak': Water.mountainPeak,
  'stream-course': Water.streamCourse,
  'groundwater-cutaway': Water.groundwaterCutaway,
  'cycle-arrow': Water.cycleArrow,

  // Ancient Pompeii
  vesuvius: Pompeii.vesuvius,
  'pompeii-street': Pompeii.pompeiiStreet,
  'pompeii-villa': Pompeii.pompeiiVilla,
  thermopolium: Pompeii.thermopolium,
  'forum-colonnade': Pompeii.forumColonnade,
  amphitheatre: Pompeii.amphitheatre,
  'plaster-cast': Pompeii.plasterCast,
  'fresco-wall': Pompeii.frescoWall,
  'ash-fall': Pompeii.ashFall,

  // Leonardo da Vinci's Studio
  ornithopter: Vinci.ornithopter,
  'aerial-screw': Vinci.aerialScrew,
  'vinci-cart': Vinci.selfPropelledCart,
  'vitruvian-panel': Vinci.vitruvianPanel,
  workbench: Vinci.workbench,
  'codex-stand': Vinci.codexStand,
  'easel-painting': Vinci.easelPainting,
  'war-machine': Vinci.warMachine,
  'studio-building': Vinci.studioBuilding,

  // Ellis Island
  'ellis-main-building': Ellis.ellisMainBuilding,
  'statue-of-liberty': Ellis.statueOfLiberty,
  steamship: Ellis.steamship,
  'ferry-pier': Ellis.ferryPier,
  'baggage-pile': Ellis.baggagePile,
  'inspection-line': Ellis.inspectionLine,
  'manifest-board': Ellis.manifestBoard,

  // The U.S. Capitol
  'capitol-building': Capitol.capitolBuilding,
  'capitol-dome': Capitol.capitolDome,
  'washington-monument': Capitol.washingtonMonument,
  'reflecting-pool': Capitol.reflectingPool,
  'chamber-desks': Capitol.chamberDesks,
  'statuary-figure': Capitol.statuaryFigure,
  // NOT 'flag-pole' -- see the note on 'lunar-solar-array'. Greenbush.flagPole won that
  // key, so this builder never rendered anywhere at all. Ellis Island and the Capitol are
  // both moved onto this one; The Neighborhood and Greenbush keep the bare key, which is
  // the builder they have always actually been getting.
  'capitol-flag-pole': Capitol.flagPole,
  'capitol-west-front': Capitol.capitolWestFront,
  'capitol-great-dome': Capitol.capitolGreatDome,

  // The Great Barrier Reef
  'sea-turtle': Barrier.seaTurtle,
  'manta-ray': Barrier.mantaRay,
  'staghorn-coral': Barrier.staghornCoral,
  'plate-coral': Barrier.plateCoral,
  'potato-cod': Barrier.potatoCod,
  'bleached-patch': Barrier.bleachedPatch,

  // The Delta River Boat
  'paddle-steamer': Delta.paddleSteamer,
  'cotton-bales': Delta.cottonBales,
  'levee-landing': Delta.leveeLanding,
  'cypress-tree': Delta.cypressTree,
  pirogue: Delta.pirogue,
  'channel-marker': Delta.channelMarker,
  'reed-bed': Delta.reedBed,

  // The Roman Colosseum
  colosseum: Rome.colosseum,
  hypogeum: Rome.hypogeum,
  'arch-of-constantine': Rome.archOfConstantine,
  gladiator: Rome.gladiator,
  'stone-pine': Rome.stonePine,
  'italian-cypress': Rome.italianCypress,
  'travertine-rubble': Rome.travertineRubble,
  'forum-columns': Rome.forumColumns,
  'she-wolf-column': Rome.sheWolfColumn,
  'roman-fountain': Rome.romanFountain,
  'basalt-paving': Rome.basaltPaving,

  // Machu Picchu
  'inca-wall': Andes.incaWall,
  'inca-terraces': Andes.incaTerraces,
  'temple-of-the-sun': Andes.templeOfTheSun,
  intihuatana: Andes.intihuatana,
  'inca-house': Andes.incaHouse,
  'inca-stairs': Andes.incaStairs,
  'inca-fountain': Andes.incaFountain,
  'andean-peak': Andes.andeanPeak,
  'cloud-bank': Andes.cloudBank,
  // RETIRED FROM THE LAYOUT, KEPT IN THE TABLE. Machu Picchu now places the shipped
  // model (`startup-llama`) instead, but this key is PERSISTED: it is inside every copy
  // of world 21 a student has already saved, downloaded or sent a classmate. Deleting it
  // would not tidy anything up -- buildProp() throws on an unknown name, so it would turn
  // somebody's saved world into three missing objects and three console lines. Same rule
  // the retired moveX/moveY/moveZ blocks follow.
  llama: Andes.llama,
  'polylepis-tree': Andes.polylepisTree,
  'andean-flowers': Andes.andeanFlowers,
  'terrace-crop': Andes.terraceCrop,
  'granite-outcrop': Andes.graniteOutcrop,
  'ichu-grass': Andes.ichuGrass,

  // The Taj Mahal
  'taj-mahal': Taj.tajMahal,
  'taj-minaret': Taj.tajMinaret,
  'taj-gateway': Taj.tajGateway,
  'taj-mosque': Taj.tajMosque,
  'charbagh-canal': Taj.charbaghCanal,
  'garden-cypress': Taj.gardenCypress,
  'marble-screen': Taj.marbleScreen,
  cenotaph: Taj.cenotaph,

  // Red Square
  'st-basils': Moscow.stBasils,
  'kremlin-wall': Moscow.kremlinWall,
  'kremlin-tower': Moscow.kremlinTower,
  'lenin-mausoleum': Moscow.leninMausoleum,
  'gum-store': Moscow.gumStore,
  'history-museum': Moscow.historyMuseum,
  'square-paving': Moscow.squarePaving,
  'snow-drift': Moscow.snowDrift,
  'birch-tree': Moscow.birchTree,

  // A Bug's Life
  ant: Bug.ant,
  aphid: Bug.aphid,
  ladybird: Bug.ladybird,
  'ant-hill': Bug.antHill,
  'nest-cutaway': Bug.nestCutaway,
  'pheromone-trail': Bug.pheromoneTrail,
  'food-item': Bug.foodItem,
  'grass-blade': Bug.grassBlade,
  'grass-clump': Bug.grassClump,
  clover: Bug.clover,
  'dandelion-clock': Bug.dandelionClock,
  'fallen-leaf': Bug.fallenLeaf,
  twig: Bug.twig,
  'pebble-field': Bug.pebbleField,
  toadstool: Bug.toadstool,
  'water-drop': Bug.waterDrop,

  // Inside an Animal Cell
  'cell-nucleus': Cell.cellNucleus,
  mitochondrion: Cell.mitochondrion,
  'rough-er': Cell.roughER,
  'smooth-er': Cell.smoothER,
  'golgi-body': Cell.golgiBody,
  'membrane-panel': Cell.membranePanel,
  'membrane-wall': Cell.membraneWall,
  lysosome: Cell.lysosome,
  'transport-vesicle': Cell.transportVesicle,
  'free-ribosome': Cell.freeRibosome,
  'centriole-pair': Cell.centriolePair,
  'cytoskeleton-strand': Cell.cytoskeletonStrand,
  'organelle-tag': Cell.organelleTag,

  // Inside a Twister
  'tornado-funnel': Storm.tornadoFunnel,
  'supercell-base': Storm.supercellBase,
  'rain-curtain': Storm.rainCurtain,
  'chase-vehicle': Storm.chaseVehicle,
  'doppler-truck': Storm.dopplerTruck,
  'storm-probe': Storm.stormProbe,
  'wrecked-farmhouse': Storm.wreckedFarmhouse,
  'prairie-barn': Storm.prairieBarn,
  'grain-silo': Storm.grainSilo,
  'farm-windmill': Storm.farmWindmill,
  'wheat-patch': Storm.wheatPatch,
  'debris-field': Storm.debrisField,
  'power-pole': Storm.powerPole,
  'hay-bale': Storm.hayBale,
  'snapped-tree': Storm.snappedTree,
  'ef-scale-board': Storm.efScaleBoard,

  // Big Ben & Westminster
  'elizabeth-tower': London.elizabethTower,
  'westminster-wing': London.westminsterWing,
  'victoria-tower': London.victoriaTower,
  'westminster-bridge': London.westminsterBridge,
  'thames-water': London.thamesWater,
  'embankment-wall': London.embankmentWall,
  'embankment-lamp': London.embankmentLamp,
  'phone-box': London.phoneBox,
  routemaster: London.routemaster,
  'plane-tree': London.planeTree,
  'great-dial': London.greatDial,
  'thames-pier': London.thamesPier,
  'thames-wheel': London.thamesWheel,
  'london-terrace': London.londonTerrace,

  // A Rabbit's Den
  rabbit: Warren.rabbit,
  'warren-cutaway': Warren.warrenCutaway,
  'burrow-entrance': Warren.burrowEntrance,
  'meadow-clump': Warren.meadowClump,
  'meadow-flowers': Warren.meadowFlowers,
  'bramble-thicket': Warren.brambleThicket,
  'hawthorn-tree': Warren.hawthornTree,
  butterfly: Warren.butterfly,
  'chalk-boulder': Warren.chalkBoulder,

  // Cologne Cathedral
  'cologne-cathedral': Cologne.cologneCathedral,
  'restoration-crane': Cologne.restorationCrane,
  'scaffold-bay': Cologne.scaffoldBay,
  domplatte: Cologne.domplatte,
  'altstadt-house': Cologne.altstadtHouse,

  // Whimsical World
  carousel: Whimsy.carousel,
  'mushroom-house': Whimsy.mushroomHouse,
  'lollipop-tree': Whimsy.lollipopTree,
  'rainbow-arch': Whimsy.rainbowArch,
  'floating-island': Whimsy.floatingIsland,
  'hot-air-balloon': Whimsy.hotAirBalloon,
  'wind-up-toy': Whimsy.windUpToy,
  'giant-flower': Whimsy.giantFlower,
  'gumdrop-rock': Whimsy.gumdropRock,
  'cloud-puff': Whimsy.cloudPuff,
  'spiral-tower': Whimsy.spiralTower,
  'stepping-stones': Whimsy.steppingStones,

  // Space Station Survival
  'station-module': Station.stationModule,
  'station-cupola': Station.stationCupola,
  'docking-node': Station.dockingNode,
  'solar-array': Station.solarArray,
  'radiator-panel': Station.radiatorPanel,
  'truss-segment': Station.trussSegment,
  'robotic-arm': Station.roboticArm,
  'station-deck': Station.stationDeck,
  'deck-bay': Station.deckBay,
  'cargo-pod': Station.cargoPod,
  'supply-crate': Station.supplyCrate,
  'eva-suit': Station.evaSuit,
  'antenna-dish': Station.antennaDish,
  'mars-globe': Station.marsGlobe,

  // The Constellations. The five `sky-*` keys and `milky-way` / `moon-in-sky` are shared
  // with the Telescope Observatory -- the same night sky hangs over both worlds, which is
  // the point of them being props rather than something baked into a theme.
  'constellation-board': Sky.constellationBoard,
  'sky-constellation': Sky.skyConstellation,
  'sky-star': Sky.skyStar,
  'armillary-sphere': Sky.armillarySphere,
  'sky-wheel-stand': Sky.skyWheelStand,
  'sky-wheel-disc': Sky.skyWheelDisc,
  'spectral-row': Sky.spectralRow,
  'polaris-sight': Sky.polarisSight,
  'milky-way': Sky.milkyWay,
  'moon-in-sky': Sky.moonInSky,
  meteor: Sky.meteor,
  'chart-table': Sky.chartTable,
  'red-lamp': Sky.redLamp,

  // Telescope Observatory
  'observatory-drum': Observatory.observatoryDrum,
  'observatory-dome': Observatory.observatoryDome,
  'great-telescope': Observatory.greatTelescope,
  'dome-catwalk': Observatory.domeCatwalk,
  'control-desk': Observatory.controlDesk,
  'observatory-wing': Observatory.observatoryWing,
  'student-dome': Observatory.studentDome,
  'dobsonian-telescope': Observatory.dobsonianTelescope,
  'mesquite-tree': Observatory.mesquiteTree,
  'desert-shrub': Observatory.desertShrub,
  'dry-grass': Observatory.dryGrass,
  'all-sky-camera': Observatory.allSkyCamera,
  'radio-dish': Observatory.radioDish,

  // Seattle Center
  'space-needle': Seattle.spaceNeedle,
  'international-fountain': Seattle.internationalFountain,
  'monorail-guideway': Seattle.monorailGuideway,
  'monorail-train': Seattle.monorailTrain,
  'monorail-station': Seattle.monorailStation,
  'science-arches': Seattle.scienceArches,
  'science-pavilion': Seattle.sciencePavilion,
  'science-orrery': Seattle.scienceOrrery,
  'science-rover': Seattle.scienceRover,
  'science-rocket': Seattle.scienceRocket,
  'pop-museum': Seattle.popMuseum,
  'chihuly-tower': Seattle.chihulyTower,
  'chihuly-glasshouse': Seattle.chihulyGlasshouse,
  'armory-hall': Seattle.armoryHall,
  'sonic-bloom': Seattle.sonicBloom,
  'douglas-fir': Seattle.douglasFir,
  'japanese-maple': Seattle.japaneseMaple,
  'flowering-cherry': Seattle.floweringCherry,
  'rhododendron-bed': Seattle.rhododendronBed,
  'plaza-paving': Seattle.plazaPaving,

  // Robot Challenge World
  robot: Robot.robot,
  'robot-pad': Robot.robotPad,
  'charge-dock': Robot.chargeDock,
  'parts-crate': Robot.partsCrate,
  'gear-pylon': Robot.gearPylon,
  'beacon-post': Robot.beaconPost,
  'cone-marker': Robot.coneMarker,
  'tool-bench': Robot.toolBench,
  'ball-run': Robot.ballRun,
  'signal-arch': Robot.signalArch,

  // Greenbush Science Center
  'science-center': Greenbush.scienceCenter,
  'exhibit-plinth': Greenbush.exhibitPlinth,
  'plasma-globe': Greenbush.plasmaGlobe,
  'van-de-graaff': Greenbush.vanDeGraaff,
  'foucault-pendulum': Greenbush.foucaultPendulum,
  'lab-bench': Greenbush.labBench,
  'periodic-wall': Greenbush.periodicWall,
  'turbine-demo': Greenbush.turbineDemo,
  'newton-cradle': Greenbush.newtonCradle,
  'parking-lot': Greenbush.parkingLot,
  'clipped-shrub': Greenbush.clippedShrub,
  'monument-sign': Greenbush.monumentSign,
  'flag-pole': Greenbush.flagPole,

  // Volcanoes & Rocks
  'cutaway-volcano': Volcano.cutawayVolcano,
  'ash-plume': Volcano.ashPlume,
  'lava-flow': Volcano.lavaFlow,
  'lava-fountain': Volcano.lavaFountain,
  'lava-lake': Volcano.lavaLake,
  'pahoehoe-field': Volcano.pahoehoeField,
  fumarole: Volcano.fumarole,
  'rock-specimen': Volcano.rockSpecimen,
  'basalt-colonnade': Volcano.basaltColonnade,
  'scoria-field': Volcano.scoriaField,
  'volcanic-bomb': Volcano.volcanicBomb,
  'rock-cycle-chart': Volcano.rockCycleChart,

  // JavaScript Basics
  'code-beacon': JsBasics.codeBeacon,
  'beacon-lamp': JsBasics.beaconLamp,
  'code-board': JsBasics.codeBoard,
  'block-board': blockBoard,

  // Stand on the Earth.
  'se-earth-shell': EarthSky.earthShell,
  'se-floor-marks': EarthSky.floorMarks,
  'se-lab-sun': EarthSky.labSun,
  'se-moon-ring': EarthSky.moonRing,
  'se-moon': EarthSky.orbitingMoon,
  'se-moon-clock': EarthSky.moonClock,
  'se-season-orrery': EarthSky.seasonOrrery,
  'se-sky-bowl': EarthSky.skyBowl,
  'se-season-dial': EarthSky.seasonDial,
  'se-calendar-post': EarthSky.calendarPost,
  'se-daylight-column': EarthSky.daylightColumn,
  'se-daylight-gauge': EarthSky.daylightGauge,
  'se-true-scale-earth': EarthSky.trueScaleEarth,
  'se-true-scale-moon': EarthSky.trueScaleMoon,

  // Atom Hall.
  'ah-skyline': Atom.skyline,
  'ah-table-floor': Atom.tableFloor,
  'ah-hall-ring': Atom.hallRing,
  'ah-trend-button': Atom.trendButton,
  'ah-table-map': Atom.tableMap,
  'ah-molecule': Atom.molecule,
  'ah-salt-crystal': Atom.saltCrystal,
  'ah-tank': Atom.tank,
  'ah-particle': Atom.particle,
  'ah-thermostat': Atom.thermostat,
  'ah-thermometer': Atom.thermometerFrame,
  'ah-thermometer-column': Atom.thermometerColumn,
  'ah-burner': Atom.burner,

  // Newton's Midway.
  'mw-ruler-wall': Midway.rulerWall,
  'mw-drop-tower': Midway.dropTower,
  'mw-drop-car': Midway.dropCar,
  'mw-drop-post': Midway.dropPost,
  'mw-cannon-base': Midway.cannonBase,
  'mw-cannon-barrel': Midway.cannonBarrel,
  'mw-test-ball': Midway.testBall,
  'mw-range-deck': Midway.rangeDeck,
  'mw-test-track': Midway.testTrack,
  'mw-test-cart': Midway.testCart,
  'mw-coaster-track': Midway.coasterTrack,
  'mw-coaster-pod': Midway.coasterPod,
  'mw-energy-frame': Midway.energyFrame,
  'mw-energy-bar': Midway.energyBar,
  'mw-bumper-arena': Midway.bumperArena,
  'mw-bumper-car': Midway.bumperCar,
  'mw-scoreboard': Midway.scoreboard,
  'mw-pendulum-frame': Midway.pendulumFrame,
  'mw-pendulum-arm': Midway.pendulumArm,
  'mw-swing-tower': Midway.swingTower,
  'mw-swing-hub': Midway.swingHub,
  'mw-swing-chair': Midway.swingChair,
  'mw-ferris-frame': Midway.ferrisFrame,
  'mw-ferris-wheel': Midway.ferrisWheel,
  'mw-fair-tent': Midway.fairTent,
  'mw-bunting': Midway.bunting,
  'mw-midway-path': Midway.midwayPath,
  // The Hall of Light.
  'hl-bench': Optics.lightBench,
  'hl-laser': Optics.laser,
  'hl-beam': Optics.beamBead,
  'hl-flat-mirror': Optics.flatMirror,
  'hl-periscope': Optics.periscope,
  'hl-brick-wall': Optics.brickWall,
  'hl-eye': Optics.eyeTarget,
  'hl-water-tank': Optics.waterTank,
  'hl-fish': Optics.tankFish,
  'hl-glass-block': Optics.glassBlock,
  'hl-light-rod': Optics.lightRod,
  'hl-prism': Optics.prism,
  'hl-lens': Optics.convergingLens,
  'hl-screen': Optics.lightScreen,
  'hl-clear-button': Optics.clearButton,
  'hl-hall': Optics.hall,
  'code-spinner': JsBasics.codeSpinner,
  'mood-crystal': JsBasics.moodCrystal,
  'practice-block': JsBasics.practiceBlock,

  // Simon in the Land of Chalk Drawings
  'chalk-simon': Chalk.chalkSimon,
  'chalk-puppy': Chalk.chalkPuppy,
  'chalk-rocket': Chalk.chalkRocket,
  'chalk-rainbow': Chalk.chalkRainbow,
  'chalk-sun': Chalk.chalkSun,
  'chalk-cloud': Chalk.chalkCloud,
  'chalk-bird': Chalk.chalkBird,
  'chalk-house': Chalk.chalkHouse,
  'chalk-tree': Chalk.chalkTree,
  'chalk-flowers': Chalk.chalkFlowers,
  'chalk-fence': Chalk.chalkFence,
  'chalk-signpost': Chalk.chalkSignpost,
  'chalk-kite': Chalk.chalkKite,
  'chalk-train': Chalk.chalkTrain,
  'chalk-butterfly': Chalk.chalkButterfly,
  'chalk-blackboard': Chalk.chalkBlackboard,
  'chalk-easel': Chalk.chalkEasel,
  'chalk-path': Chalk.chalkPath,
  'reef-horizon': Barrier.reefHorizon,

  // Alice in Wonderland
  alice: Wonder.alice,
  'cheshire-cat': Wonder.cheshireCat,
  'mad-hatter': Wonder.madHatter,
  'white-rabbit': Wonder.whiteRabbit,
  'tea-table': Wonder.teaTable,
  'tea-chair': Wonder.teaChair,
  'giant-teacup': Wonder.giantTeacup,
  'giant-mushroom': Wonder.giantMushroom,
  'mushroom-ring': Wonder.mushroomRing,
  'wonder-tree': Wonder.wonderTree,
  'wonder-flower': Wonder.wonderFlower,
  'rose-bush': Wonder.roseBush,
  'heart-hedge': Wonder.heartHedge,
  'rabbit-hole': Wonder.rabbitHole,
  'card-soldier': Wonder.cardSoldier,
  'wonder-signpost': Wonder.wonderSignpost,
  'drink-me-table': Wonder.drinkMeTable,
  'wonder-clock': Wonder.wonderClock,
  'wonder-sparkles': Wonder.wonderSparkles,

  // The Neighborhood
  'nb-house': Neighborhood.nbHouse,
  'nb-colonial': Neighborhood.nbColonial,
  'nb-chapel': Neighborhood.nbChapel,
  'nb-shop': Neighborhood.nbShop,
  'nb-brick-block': Neighborhood.nbBrickBlock,
  'nb-red-block': Neighborhood.nbRedBlock,
  'nb-factory': Neighborhood.nbFactory,
  'nb-tower-hall': Neighborhood.nbTowerHall,
  'nb-modern-school': Neighborhood.nbModernSchool,
  'nb-motel': Neighborhood.nbMotel,
  'nb-barn': Neighborhood.nbBarn,
  'nb-street-grid': Neighborhood.nbStreetGrid,
  'nb-trolley': Neighborhood.nbTrolley,
  'nb-car': Neighborhood.nbCar,
  'nb-tractor': Neighborhood.nbTractor,
  'nb-tree': Neighborhood.nbTree,
  'nb-conifer': Neighborhood.nbConifer,
  'nb-hedge': Neighborhood.nbHedge,
  'nb-rock-hill': Neighborhood.nbRockHill,
  'nb-stop-sign': Neighborhood.nbStopSign,
  'nb-mailbox': Neighborhood.nbMailbox,
  'nb-picket-fence': Neighborhood.nbPicketFence,

  // Sunflower
  sunflower: Sunflower.sunflower,
  'sunflower-stand': Sunflower.sunflowerStand,
  'sunflower-seed': Sunflower.sunflowerSeed,
  'fallen-head': Sunflower.fallenHead,
  'seed-scatter': Sunflower.seedScatter,
  'field-mouse': Sunflower.fieldMouse,
  'nest-bank': Sunflower.nestBank,
  // NOT 'nest-cutaway': that key is A Bug's Life's ant nest, declared ~280 lines above, and
  // an object literal keeps the LAST of two identical keys silently. Declared bare here it
  // pointed every already-published copy of world 12 at a mouse burrow. Add-only, like every
  // other key in this table.
  'mouse-nest-cutaway': Sunflower.nestCutaway,
  'prairie-grass': Sunflower.prairieGrass,
  'prairie-flower': Sunflower.prairieFlower,
  'nest-material': Sunflower.nestMaterial,
  'mouse-runway': Sunflower.mouseRunway,
  'soil-clods': Sunflower.soilClods,
  'bumble-bee': Sunflower.bumbleBee,

  // The Butterfly Garden
  butterfly: Butterfly.butterfly,
  'butterfly-egg': Butterfly.butterflyEgg,
  'monarch-caterpillar': Butterfly.monarchCaterpillar,
  chrysalis: Butterfly.chrysalis,
  'emerging-adult': Butterfly.emergingAdult,
  'lifecycle-plinth': Butterfly.lifecyclePlinth,
  'garden-flower': Butterfly.gardenFlower,
  'nectar-bed': Butterfly.nectarBed,
  'garden-path': Butterfly.gardenPath,
  'puddling-pool': Butterfly.puddlingPool,
  'garden-grass': Butterfly.gardenGrass,
  'species-board': Butterfly.speciesBoard,

  // Turkle Street. Every one of these has a native HiFi twin -- this world is drawn by the
  // Babylon edition -- so the key is doing double duty: it is what a saved record rebuilds
  // through here, and it is what `HiFi/src/props/native.js` matches on to substitute the
  // photographic model. Rename one and both halves break at once.
  'ts-street': Turkle.tsStreet,
  'ts-driveway': Turkle.tsDriveway,
  'ts-walk': Turkle.tsWalk,
  'ts-ranch-house': Turkle.tsRanchHouse,
  'ts-garage': Turkle.tsGarage,
  'ts-neighbor-house': Turkle.tsNeighborHouse,
  'ts-privacy-fence': Turkle.tsPrivacyFence,
  'ts-chain-fence': Turkle.tsChainFence,
  'ts-utility-pole': Turkle.tsUtilityPole,
  'ts-street-sign': Turkle.tsStreetSign,
  'ts-mailbox': Turkle.tsMailbox,
  'ts-ac-unit': Turkle.tsAcUnit,
  'ts-trash-cart': Turkle.tsTrashCart,
  'ts-pumpkin': Turkle.tsPumpkin,
  'ts-street-tree': Turkle.tsStreetTree,
  'ts-shrub': Turkle.tsShrub,
  'ts-mulch-ring': Turkle.tsMulchRing,
  'ts-foundation-bed': Turkle.tsFoundationBed,
  'ts-leaf-drift': Turkle.tsLeafDrift,

  // Small Change
  'sc-kitchen-room': Money.kitchenRoom,
  'sc-coin-stack': Money.coinStack,
  'sc-loose-coin': Money.looseCoin,
  'sc-bill': Money.moneyBill,
  'sc-pay-stub': Money.payStub,
  'sc-phone': Money.phone,
  'sc-receipt': Money.longReceipt,
  'sc-sprout': Money.moneySprout,
  'sc-jar-lid': Money.jarLidSoil,
  'sc-ruler': Money.standingRuler,
  'sc-ice-cube': Money.iceCube,
  'sc-saucer': Money.saucer,
  'sc-debt-balloon': Money.debtBalloon,
  'sc-bank-card': Money.bankCard,
  'sc-car-key': Money.carKey,
  'sc-mug': Money.spilledMug,
  'sc-rainy-jar': Money.rainyDayJar,
  'sc-jar-savings': Money.jarSavings,
  'sc-pencil': Money.chartPencil,
  'sc-graph-sheet': Money.graphSheet,
  'sc-calculator': Money.calculator,
  'sc-mail-pile': Money.mailPile,
  'sc-fact-board': Money.factBoard,
  // A Cabin Christmas
  'xmas-cabin': Xmas.logCabin,
  'xmas-deck': Xmas.cabinDeck,
  'xmas-fireplace': Xmas.stoneFireplace,
  'xmas-tree': Xmas.christmasTree,
  'xmas-star': Xmas.treeStar,
  'xmas-gifts': Xmas.giftPile,
  'xmas-train-track': Xmas.trainTrack,
  'xmas-toy-train': Xmas.toyTrain,
  'xmas-sofa': Xmas.cabinSofa,
  'xmas-armchair': Xmas.plaidArmchair,
  'xmas-cocoa-table': Xmas.cocoaTable,
  'xmas-fur-rug': Xmas.furRug,
  'xmas-chandelier': Xmas.candleChandelier,
  'xmas-snow-spruce': Xmas.snowSpruce,
  'xmas-snowman': Xmas.snowman,
  'xmas-sleigh': Xmas.sleigh,
  'xmas-lantern-row': Xmas.lanternRow,
  'xmas-snow-path': Xmas.snowPath,
  'xmas-snow-mound': Xmas.snowMound,
  // Under the Sea, rebuilt
  'sea-caustics': Sea.seaCaustics,
  'barrel-sponge': Sea.barrelSponge,
  'coral-colony': Sea.coralColony,
  'silver-school': Sea.silverSchool,
  'reef-fish': Sea.reefFish,
  'green-turtle': Sea.greenTurtle,
  'manta-glide': Sea.mantaGlide,
  'jellyfish-drift': Sea.jellyfishDrift,
  'sea-horse': Sea.seahorse,
  'reef-crab': Sea.reefCrab,
  'sea-weed-tall': Sea.seaWeedTall,
  'sea-shipwreck': Sea.shipwreck,
  'treasure-chest': Sea.treasureChest,
  'sunken-cannon': Sea.sunkenCannon,
  'sunken-anchor': Sea.sunkenAnchor,
  'sea-submersible': Sea.submersible,
  'dive-platform': Sea.divePlatform,
  'xmas-falling-snow': Xmas.fallingSnow,
  // micro:bit Lab (MicrobitProps.js). The rover itself is the Robot Challenge World's `robot`.
  'mb-rover-pad': Microbit.roverPad,
  'shake-table': Microbit.shakeTable,
  'mb-shaker': Microbit.shaker,
  'shake-table-deck': Microbit.shakeTableDeck,
  'mb-model-building': Microbit.modelBuilding,
  'mb-seismograph': Microbit.seismograph,
  'mb-seismo-pen': Microbit.seismoPen,
  'mb-clear-button': Microbit.marksClearButton,
  'mb-giant-microbit': Microbit.giantMicrobit,
  'mb-lab-yard': Microbit.labYard,
  // A Bug's Life (BugProps.js, bugs/).
  'ant-line': Bug.antLine,
  'aphid-stem': Bug.aphidStem,
  'scent-circle': Bug.scentCircle,
  'mycelium-net': Bug.myceliumNet,
  'tall-grass': Bug.tallGrass,
  'meadow-wall': Bug.meadowWall,
  'bee-balm': Bug.beeBalm,
  'milkweed': Bug.milkweed,
  'meadow-bee': Bug.meadowBee,
  'meadow-snail': Bug.meadowSnail,
  'woodlouse': Bug.woodlouse,
  'grasshopper': Bug.grasshopper,
  'dragonfly': Bug.dragonfly,
  'dew-web': Bug.dewWeb,
  'meadow-floor': Bug.meadowFloor,
  'giant-cookie': Bug.giantCookie,
  'lolly-stick': Bug.lollyStick,
  'giant-coin': Bug.giantCoin,
  'picnic-cloth': Bug.picnicCloth,
  'giant-flowerpot': Bug.giantFlowerpot,
  'garden-trowel': Bug.gardenTrowel,
  'fence-foot': Bug.fenceFoot,
  // The Moon and Mars (props/space/).
  'astronaut': Space.astronaut,
  'lunar-buggy': Space.lunarBuggy,
  'buggy-circuit': Space.buggyCircuit,
  'moon-base': Space.moonBase,
  'moon-highlands': Space.moonHighlands,
  'moon-crater-bowl': Space.moonCraterBowl,
  'split-boulder': Space.splitBoulder,
  'mars-dome-garden': Space.domeGarden,
  'rover-garage': Space.roverGarage,
  'crew-rover': Space.crewRover,
  'crew-rover-circuit': Space.crewRoverCircuit,
  'scout-copter': Space.scoutCopter,
  'landing-pad': Space.landingPad,
  'mars-horizon': Space.marsHorizon,
  // The Park (park/). `bird-flock` is for any world with a sky.
  'bird-flock': Park.birdFlock,
  'great-blue-heron': Park.greatBlueHeron,
  'pond-dragonflies': Park.dragonflies,
  'park-plaza': Park.parkPlaza,
  'red-maple': Park.redMaple,
  // The Laboratory (LabEquipmentProps.js, LabBuildingProps.js).
  ...LAB_EQUIPMENT,
  ...LAB_BUILDING,
  // The Museum and the Library (halls/).
  ...HALLS,
  // Dinosaur Island (dino/).
  alamosaurus,
  'dino-hatchling': dinoHatchling,
  'jungle-wall': Jungle.jungleWall,
  'island-floor': Island.islandFloor,
  'island-sea': Island.islandSea,
  'rock-shelf': Island.rockShelf,
  'island-volcano': Island.islandVolcano,
  'dino-lagoon': Island.dinoLagoon,
  'pterosaur-flock': Island.pterosaurFlock,
  dragonflies: Island.dragonflies,
  'island-boat': Dig.islandBoat,
  'lookout-rail': Dig.lookoutRail,
  // Fantastic Voyage (body/).
  ...BODY_PLACE,
  // Robot Challenge World (robots/).
  ...ROBOT_ARENA,
  ...PAVILION,
  // Ancient Pompeii.
  'pompeii-temple': Pompeii.romanTemple,
  'pompeii-fountain': Pompeii.streetFountain,
  'pompeii-square': Pompeii.townSquare,
  'pompeii-dog-mosaic': Pompeii.dogMosaic,
  'pompeii-ash-column': Pompeii.ashColumn,
  'pompeii-vineyard': Pompeii.vineyard,
  'pompeii-garden-wall': Pompeii.gardenWall,
  'gladiator-yard': Rome.gladiatorYard,
  'taj-inlay-panel': Taj.inlayPanel,
  'rhine-bridge': Cologne.rhineBridge,
  'onion-dome': Moscow.onionDome,
  'kremlin-cathedrals': Moscow.kremlinCathedrals,
};

// Rebuilds a preset prop from its saved record. Throws on an unknown name rather than
// silently dropping the object, so a typo in a world layout surfaces immediately
// instead of leaving a mysterious hole in the world.
export function buildProp(name, options = {}) {
  const builder = PROP_BUILDERS[name];
  if (!builder) throw new Error(`Unknown preset prop: "${name}"`);
  // Boards written before the menu became a bar of buttons name places that are gone (MenuWords.js).
  const object3D = builder(withMenuWords(options));
  object3D.userData.presetProp = name;
  // The wind is applied HERE, by key, rather than from inside each builder: one place, no
  // edits to forty prop files, and opt-in by name so nothing sways that should not. A
  // hedge moves and a stone wall does not, and no property of the geometry can tell you
  // which -- it is a judgement about what the thing IS.
  const wind = WIND_PROPS.get(name);
  if (wind) applyWind(object3D, wind);
  return object3D;
}
