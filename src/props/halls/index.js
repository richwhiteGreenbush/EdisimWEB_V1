// The Museum and the Library: their buildings and what was made for them. Keys are saved in worlds.
import { museumBuilding } from './MuseumHall.js';
import { danceSculpture, greatMobile } from './MuseumArt.js';
import { hallLabel, hallClock, museumCase, galleryBench, studioBench, kickWheel, museumForecourt } from './Furniture.js';
import { foldingScreen, wovenCloth } from './Murals.js';
import { libraryBuilding } from './LibraryHall.js';
import { readingTables, deweyHeaders, writingTimeline, seaChart, readingTree, beanbags, bigBook, catChair, sunShafts, stoneOwl, libraryForecourt } from './LibraryThings.js';

export const HALLS = {
  'museum-great-hall': museumBuilding,
  'museum-forecourt': museumForecourt,
  'museum-dance': danceSculpture,
  'museum-great-mobile': greatMobile,
  'museum-case': museumCase,
  'museum-bench': galleryBench,
  'museum-studio-bench': studioBench,
  'museum-kick-wheel': kickWheel,
  'museum-folding-screen': foldingScreen,
  'museum-woven-cloth': wovenCloth,
  'library-grand-hall': libraryBuilding,
  'library-forecourt': libraryForecourt,
  'library-tables': readingTables,
  'library-sunbeams': sunShafts,
  'library-dewey-headers': deweyHeaders,
  'library-timeline': writingTimeline,
  'library-sea-chart': seaChart,
  'library-reading-tree': readingTree,
  'library-beanbags': beanbags,
  'library-big-book': bigBook,
  'library-cat-chair': catChair,
  'library-stone-owl': stoneOwl,
  'hall-label': hallLabel,
  'hall-clock': hallClock,
};
