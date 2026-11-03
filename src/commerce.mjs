export function totals(lines, products) {
  let subtotal=0;
  for(const line of lines){const p=products.find(p=>p.id===line.id);if(!p||!Number.isInteger(line.qty)||line.qty<1||line.qty>99)throw new Error('Invalid cart item');subtotal+=p.price*line.qty;}
  return {subtotal,shipping:0,total:subtotal};
}
export function validateCart(lines,products,stock){
  if(!lines.length)throw new Error('Your cart is empty.');
  const counts=new Map();
  for(const line of lines){const p=products.find(p=>p.id===line.id);if(!p)throw new Error('Product is unavailable.');if(p.source!=='warehouse'&&p.source!=='reference')throw new Error('Supplier items require a confirmed quotation.');if(!Number.isInteger(line.qty)||line.qty<1||line.qty>99)throw new Error('Choose a quantity between 1 and 99.');if(!Number.isInteger(stock[line.id])||stock[line.id]<0)throw new Error('Stock is unavailable. Please refresh the preview.');counts.set(line.id,(counts.get(line.id)||0)+line.qty);if(counts.get(line.id)>stock[line.id])throw new Error(`${p.name}: only ${stock[line.id]} available in sample stock.`);}
  return totals(lines,products);
}
export function compatibility(build){
  const issues=[];
  if(build.cpu.socket!==build.board.socket)issues.push('Processor and motherboard sockets do not match.');
  if(build.ram.generation!==build.board.generation)issues.push('Memory generation does not match the motherboard.');
  const watts=build.cpu.watts+build.gpu.watts+80;
  if(build.psu.watts<Math.ceil(watts*1.3))issues.push('Select a power supply with at least 30% capacity above estimated load.');
  return {issues,watts,total:Object.values(build).reduce((sum,item)=>sum+item.price,0)};
}
