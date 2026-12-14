/** Small helpers that keep rule files readable. Weights: 90+ conclusive, 55-84 strong, 30-54 weak. */
const make = (type) => (pattern, weight) => ({ type, pattern, weight });
export const script = make('script');
export const style = make('style');
export const resource = make('resource');
export const image = make('image');
export const attr = make('attr');
export const idAttr = make('id');
export const tag = make('tag');
export const inline = make('inline');
export const css = make('css');
export const js = make('js');
export const cookie = make('cookie');
export const cname = make('cname');
export const header = (name, pattern, weight) => ({ type: 'header', name, pattern, weight });
export const meta = (name, pattern, weight) => ({ type: 'meta', name, pattern, weight });
export const classes = (pattern, min, weight) => ({ type: 'classes', pattern, min, weight });

export const rule = (category) => (id, name, description, signals, implies) =>
  ({ id, name, category, description, signals, implies });
