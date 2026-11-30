export const LOCATION_CATEGORIES = { indoor: 'Indoor', outdoor: 'Outdoor' };
export const locationCategoryLabel = location => LOCATION_CATEGORIES[location.category] || location.category || 'Not specified';

// System colors identify the source; icons identify the particular kind.
export function locationMarkerMeta(marker, game) {
  if (marker.kind === 'item') {
    const item = game.items?.[marker.refId];
    return item && { name: item.name, color: '#E0A23C', icon: 'box', group: 'item' };
  }
  if (marker.kind === 'sensor') {
    const sensor = game.sensors?.[marker.refId];
    return sensor && { name: sensor.label || sensor.id, color: '#3EC6D6', icon: 'radar', group: 'sensor' };
  }
  const node = game.nodes?.[marker.refId];
  if (!node) return null;
  const icon = { character: 'user', group: 'users', item: 'box', storyLocation: 'pin', storyBeat: 'flag', event: 'flag', quest: 'flag', concept: 'layers', framework: 'cog' }[node.kind] || node.icon || 'flag';
  return { name: node.title, color: node.kind === 'group' ? '#73CCB2' : '#5CA8F5', icon, group: node.kind === 'group' ? 'group' : 'narrative' };
}
