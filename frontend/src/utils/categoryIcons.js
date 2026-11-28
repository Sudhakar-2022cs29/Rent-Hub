import { Laptop, Bike, Smartphone, Camera, Sofa, Wrench, Package } from 'lucide-react';

// Categories store an emoji `icon` in the DB; the UI uses consistent SVG icons
// keyed by slug instead, falling back to a generic box for new categories.
const ICONS = {
  laptop: Laptop,
  bike: Bike,
  mobile: Smartphone,
  camera: Camera,
  furniture: Sofa,
  tools: Wrench,
};

export const getCategoryIcon = (slug) => ICONS[slug] || Package;
