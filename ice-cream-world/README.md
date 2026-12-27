# Ice Cream World

A 3D ice cream factory in a solarpunk city that works like a web app on AWS. Follow an order from the customer through CloudFront, the internet gateway, the load balancer, the network ACL and the security group to EC2, containers or Lambda, and back. Break the network, repair it, or walk around and talk to the staff.

It follows the plan of the original diagram, `IceCreamWorld_AWS_PMartinezPancorbo.html`. No build step: serve the repository and open `ice-cream-world/`.

## Files

| File | What it does |
| --- | --- |
| `js/sim.js` | The network: settings, hops, addresses, error codes and the ten repairs. No graphics |
| `js/world.js` | The factory, on the diagram's coordinates, its people, fences, gates and checkpoints |
| `js/city.js` | The solarpunk city around it |
| `js/app.js` | Camera, touch, the journey of an order, the control room, repairs and walking |
| `js/talk.js` | What the staff say, and the guide |
| `js/tutorial.js` | The mini tutorial and the list of controls, for touch and for mouse and keyboard |
| `js/kit.js` | Building blocks: rounded boxes, awnings, scoops, cones, signs |
| `ml/` | Modules from `madrid-libre/js/`. Changed here: `me.js` (an apron pattern), `pines.js`, `cat.js`; `world.js`, `lines.js` and `cars.js` are small stand-ins |
| `lib/` | three.js r170 and small readers with the interface of its add-ons |

After changing `js/sim.js`, run `node ice-cream-world/tests/sim.test.mjs`.

## Where it departs from the diagram

- The cheat sheet: static IPs and extreme performance belong to the Network Load Balancer. The Gateway Load Balancer is for firewalls and other inspection appliances.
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
