import { ShapeFactory } from '../src/domain/ShapeFactory.js';
import { registerShapes } from '../plugins/builtin/shapes.js';
import type { ShapeProvider } from '../src/domain/ShapeProvider.js';
export function factoryForTests(){
  const providers=new Map<string,ShapeProvider>();
  registerShapes({register(key,item){if(key==='shapes')providers.set(item.name,item as ShapeProvider);}});
  return new ShapeFactory(providers);
}
