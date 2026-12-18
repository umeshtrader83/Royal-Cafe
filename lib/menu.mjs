export const flavors=[
['Pistachio Silk',2750,'#d3e69e','#233f1b','Roasted pistachios, vanilla ice cream and a silky swirl of pistachio butter.','Pistachio'],
['Berry Blush',2500,'#ffbcca','#681833','Fresh strawberries blended with vanilla ice cream and a ribbon of berry purée.','Strawberry'],
['Blackout Malt',2750,'#d5afa0','#401d19','Dark cocoa, malt and vanilla ice cream finished with rich chocolate fudge.','Chocolate'],
['Salted Gold',2500,'#ffcf91','#573114','Buttery caramel and a pinch of sea salt folded into vanilla ice cream.','Caramel'],
['Violet Haze',2750,'#d0bcff','#391e64','Wild blueberries, vanilla ice cream and a smooth swirl of blueberry compote.','Blueberry'],
['Cookie Crush',2500,'#e3ded6','#302828','Chocolate sandwich cookies crushed into creamy vanilla ice cream.','Cookies'],
['Cherry Velvet',2500,'#902534','#ffe2db','Dark sweet cherries churned into vanilla bean with a ribbon of ruby syrup and shaved dark chocolate.','Cherry'],
['Banoffee Hour',2500,'#ffdb72','#523212','Freckled bananas and burnt-butter toffee with a biscuit crumb base and a pinch of sea salt.','Banoffee'],
['Cotton Cloud',2500,'#a6d6ff','#203858','Blue and pink vanilla bean shake topped with cotton candy, spun fresh at the counter.','Cloud'],
['Ube Moon',2750,'#57308b','#f5dfff','Purple yam blended with coconut milk and condensed cream under toasted coconut flakes.','Ube']]
flavors[2][2]='#211d26'
flavors[2][3]='#fff1df'
flavors[2][4]='Malted milk and cocoa cookies blended thick with dark fudge down the glass.'
flavors[2][5]='Malt'
export const lineup=[6,0,7,8,9,2]
export const options=[
['Size',['Small','Regular','Large'],[-500,0,500]],
['Milk',['Whole','Oat','Almond'],[0,250,250]],
['Thickness',['Light','Thick','Extra thick'],[0,0,0]],
['Sweetness',['Low','Classic','Extra'],[0,0,0]]]
export const extras=['Whipped cream','Extra drizzle','Double scoop']
export function price({id,picks,adds,qty,base=flavors[id]?.[1]}){
if(!Number.isInteger(id)||!Number.isInteger(base)||base<501||!Array.isArray(picks)||picks.length!==4||!Array.isArray(adds)||adds.length!==3||!adds.every(x=>typeof x==='boolean')||!Number.isInteger(qty)||qty<1||qty>20||!picks.every(i=>[0,1,2].includes(i)))throw Error('Invalid shake')
return qty*(base+options.reduce((n,o,i)=>n+o[2][picks[i]],0)+adds.reduce((n,x,i)=>n+(x?[150,150,500][i]:0),0))}
export const stages=['Received','Preparing','Ready','Out for delivery','Completed']
