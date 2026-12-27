# Ice Cream World

A 3D ice cream factory in a solarpunk city that works like a web app on AWS. Follow an order from the customer through CloudFront, the internet gateway, the load balancer, the network ACL and the security group to EC2, containers or Lambda, and back. Break the network, repair it, or walk around and talk to the staff.

It follows the plan of the original diagram, `IceCreamWorld_AWS_PMartinezPancorbo.html`. No build step: serve the repository and open `ice-cream-world/`.

## Files

| File | What it does |
| --- | --- |
| `js/sim.js` | The network: settings, hops, addresses, error codes and the ten repairs. No graphics |
| `js/world.js` | The factory, on the diagram's coordinates, its people, fences, gates and checkpoints |
| `js/views.js` | The three quick views (walk, eagle, drone), the drone's pilot and the round thumb pads |
| `js/product.js` | Flavours and the ice creams themselves: the same model is on the slip, in the kitchen, on the road and in the customer's hand |
| `js/kitchens.js` | The three makers at work (the EC2 cook, the ECS line of four machines, the Lambda rack and robot) and the security group's cord |
| `js/city.js` | The solarpunk city around it |
| `js/app.js` | Camera, touch, the journey of an order, the control room, repairs and walking |
| `js/talk.js` | What the staff say, and the guide |
| `js/tutorial.js` | The mini tutorial and the list of controls, for touch and for mouse and keyboard |
| `js/kit.js` | Building blocks: rounded boxes, awnings, scoops, cones, signs |
| `ml/` | Modules from `madrid-libre/js/`. Changed here: `me.js` (an apron pattern), `people.js` and `hands.js` (grips for a cone, a scoop and a stick), `pines.js`, `cat.js`; `fly.js` (only the drone); `world.js`, `lines.js` and `cars.js` are small stand-ins |
| `lib/` | three.js r170 and small readers with the interface of its add-ons |

After changing `js/sim.js`, run `node ice-cream-world/tests/sim.test.mjs`.

## Where it departs from the diagram

- The cheat sheet: static IPs and extreme performance belong to the Network Load Balancer. The Gateway Load Balancer is for firewalls and other inspection appliances.
- The four ECS machines are four containers in one task. A busy day adds whole lines, not single machines.
- The cord is one security group on every kitchen's network interface, with one gap. It isn't the border of the subnet.
- The load balancer invokes Lambda through the Lambda service, not through the subnet, so those orders travel in a tube.
- The internet gateway translates addresses and filters nothing.
- Added: DNS, a NAT gateway, a supplier and a second Availability Zone.

## Credits

Concept, diagram, drawings and logo: Pablo Martinez Pancorbo. The parts from Madrid Libre keep the terms in `madrid-libre/LICENSE.md`. An independent teaching project, not affiliated with Amazon Web Services.

- three.js: MIT, text in `lib/three-LICENSE.txt`
- Tree textures, ez-tree: MIT, text in `trees/LICENSE.txt`
- People and animations, adapted from Microsoft Rocketbox:

MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Camera

Walk and Drone let people steer; Eagle and the stops of an order keep to the front. The camera never enters a building in any view, and in Eagle it never looks at the factory from behind. `limits()` in `js/app.js` sets how far it can turn, tilt, zoom and slide, and `W.box` lists what it must stay out of: `[x0, x1, z0, z1, top, bottom]`. A box with a bottom hangs in the air, so people walk under it. Anything tall you add needs a box.

## Orders, close-ups and refusals

- `W.make(at, zone, order)` makes exactly `order.want` and returns the seconds it takes. When it is done, `out` is where it stands, and the ticket carries on from there.
- Hands and grippers hold things by contact. The cook's cone and scoop follow her real hands, the grippers close to the width of what they hold, and `hands.a.off` in the console gives the cook's largest miss in metres.
- `ATTEMPTS` in `js/sim.js` has one refused order for each level of security. `NO` holds every refusal's text: who, the words on the sign, the rule, why it exists, what the sender sees and what would help. The tests check that no refusal goes unexplained.
