import * as THREE from 'three';

const stage = document.querySelector('#stage');
const errorBox = document.querySelector('#load-error');
const label = document.querySelector('#state-label');
const buttons = [...document.querySelectorAll('.motion-button')];

try { boot(); } catch (error) { console.error(error); errorBox.hidden = false; }

function boot() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1c1b25');
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 2.15, 8.3);
  camera.lookAt(0, 1.55, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  stage.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xe9dffc, 0x38313a, 2.2));
  const key = new THREE.DirectionalLight(0xffe4d9, 3.2);
  key.position.set(-3.5, 6, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -4; key.shadow.camera.right = 4;
  key.shadow.camera.top = 5; key.shadow.camera.bottom = -3; scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9cb7, 2.1); rim.position.set(3, 3.6, -3); scene.add(rim);
  const fill = new THREE.PointLight(0xa88de8, 11, 9); fill.position.set(2.5, 2.4, 3.5); scene.add(fill);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.3, 64), new THREE.MeshStandardMaterial({ color: 0x28252f, roughness: .84 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.035; floor.receiveShadow = true; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .008, 8, 96), new THREE.MeshBasicMaterial({ color: 0x765369, transparent: true, opacity: .62 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .012; ring.scale.set(1.2, .72, 1); scene.add(ring);

  const character = buildCharacter();
  scene.add(character.root);
  let mode = 'idle', phase = 0, boost = 0, slapTime = 0;
  const clock = new THREE.Clock();

  function setMode(next) {
    if (next === 'slap') { mode = 'slap'; slapTime = 0; }
    else { mode = next; if (next !== 'boost') boost = 0; }
    label.textContent = ({idle:'Parada',walk:'Andando',fast:'Andando rápido',run:'Correndo',boost:'Acelerando',slap:'Tapa'})[mode];
    buttons.forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
  }
  buttons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
  window.addEventListener('keydown', event => {
    if (event.code === 'Space') { event.preventDefault(); setMode('idle'); return; }
    const keyMap = {'1':'idle','2':'walk','3':'fast','4':'run','5':'boost','6':'slap'};
    if (keyMap[event.key]) setMode(keyMap[event.key]);
  });

  let dragging = false, previousX = 0, previousY = 0, yaw = 0;
  renderer.domElement.addEventListener('pointerdown', event => { dragging = true; previousX = event.clientX; previousY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId); });
  renderer.domElement.addEventListener('pointerup', () => dragging = false);
  renderer.domElement.addEventListener('pointermove', event => {
    if (!dragging) return;
    yaw += (event.clientX - previousX) * .008;
    character.root.rotation.y = yaw;
    camera.position.y = THREE.MathUtils.clamp(camera.position.y - (event.clientY - previousY) * .009, 1.4, 3.2);
    camera.lookAt(0, 1.55, 0); previousX = event.clientX; previousY = event.clientY;
  });
  stage.addEventListener('wheel', event => {
    camera.position.z = THREE.MathUtils.clamp(camera.position.z + event.deltaY * .004, 5.3, 11);
    camera.lookAt(0, 1.55, 0);
  }, { passive: true });

  function resize() {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    camera.aspect = rect.width / rect.height; camera.updateProjectionMatrix();
    renderer.setSize(rect.width, rect.height, false);
  }
  new ResizeObserver(resize).observe(stage); resize();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), .04);
    const c = character;
    const walkModes = ['walk','fast','run','boost'];
    let frequency = ({walk:4.0,fast:6.2,run:8.2,boost:9.3})[mode] || 0;
    if (mode === 'boost') boost = Math.min(1, boost + dt * .5);
    const boostExtra = mode === 'boost' ? boost * 3.8 : 0;
    frequency += boostExtra;
    if (walkModes.includes(mode)) phase += dt * frequency;
    const locomoting = walkModes.includes(mode);
    const amplitude = mode === 'walk' ? .35 : mode === 'fast' ? .48 : mode === 'run' ? .69 : mode === 'boost' ? .72 : 0;
    const bounce = locomoting ? Math.abs(Math.sin(phase * 2)) * (mode === 'run' || mode === 'boost' ? .075 : .025) : 0;
    c.root.position.y = bounce + (mode === 'idle' ? Math.sin(clock.elapsedTime * 1.6) * .018 : 0);
    c.leftLeg.rotation.x = locomoting ? Math.sin(phase) * amplitude : THREE.MathUtils.damp(c.leftLeg.rotation.x, 0, 5, dt);
    c.rightLeg.rotation.x = locomoting ? Math.sin(phase + Math.PI) * amplitude : THREE.MathUtils.damp(c.rightLeg.rotation.x, 0, 5, dt);
    c.leftKnee.rotation.x = locomoting ? Math.max(0, Math.sin(phase + Math.PI)) * (mode === 'run' || mode === 'boost' ? .75 : .24) : THREE.MathUtils.damp(c.leftKnee.rotation.x, 0, 5, dt);
    c.rightKnee.rotation.x = locomoting ? Math.max(0, Math.sin(phase)) * (mode === 'run' || mode === 'boost' ? .75 : .24) : THREE.MathUtils.damp(c.rightKnee.rotation.x, 0, 5, dt);
    c.leftArm.rotation.x = locomoting ? Math.sin(phase + Math.PI) * amplitude * .75 : THREE.MathUtils.damp(c.leftArm.rotation.x, 0, 4, dt);
    c.rightArm.rotation.x = locomoting ? Math.sin(phase) * amplitude * .75 : THREE.MathUtils.damp(c.rightArm.rotation.x, 0, 4, dt);
    c.torso.rotation.x = locomoting ? Math.sin(phase * 2) * .035 : THREE.MathUtils.damp(c.torso.rotation.x, 0, 4, dt);
    c.head.rotation.z = locomoting ? Math.sin(phase) * .025 : Math.sin(clock.elapsedTime * .8) * .025;
    c.leftElbow.rotation.x = locomoting ? .12 + Math.max(0, Math.sin(phase)) * .18 : 0;
    c.rightElbow.rotation.x = locomoting ? .12 + Math.max(0, Math.sin(phase + Math.PI)) * .18 : 0;

    if (mode === 'slap') {
      slapTime += dt;
      const t = slapTime;
      const reach = Math.sin(Math.min(1, t / .25) * Math.PI / 2);
      const hit = Math.exp(-Math.pow((t - .34) / .07, 2));
      const retreat = t < .48 ? 1 : Math.max(0, 1 - (t - .48) / .32);
      c.rightArm.rotation.x = -1.05 * reach * retreat;
      c.rightArm.rotation.z = -.95 * reach * retreat;
      c.rightElbow.rotation.x = -.18 + .25 * reach;
      c.torso.rotation.y = -.12 * hit;
      c.head.rotation.z = .08 * hit;
      if (t > .95) { setMode('idle'); c.torso.rotation.y = 0; }
    } else {
      c.rightArm.rotation.z = THREE.MathUtils.damp(c.rightArm.rotation.z, 0, 6, dt);
      c.torso.rotation.y = THREE.MathUtils.damp(c.torso.rotation.y, 0, 8, dt);
    }
    renderer.render(scene, camera);
  }
  animate();
}

function buildCharacter() {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xf1c3aa, roughness: .67 });
  const suit = new THREE.MeshStandardMaterial({ color: 0x566b9d, roughness: .74 });
  const suitLight = new THREE.MeshStandardMaterial({ color: 0x8194c3, roughness: .64 });
  const hair = new THREE.MeshStandardMaterial({ color: 0xe77f9b, roughness: .48 });
  const hairDark = new THREE.MeshStandardMaterial({ color: 0xb85679, roughness: .62 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0xf0d9df, roughness: .52 });
  const eye = new THREE.MeshStandardMaterial({ color: 0x59394b, roughness: .35 });
  const white = new THREE.MeshStandardMaterial({ color: 0xfff1eb, roughness: .4 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xf3a3b8, roughness: .4 });
  const sph = new THREE.SphereGeometry(1, 28, 20);
  const capsule = (radius, length) => new THREE.CapsuleGeometry(radius, length, 4, 10);
  function part(parent, geo, mat, pos, scale) {
    const mesh = new THREE.Mesh(geo, mat); mesh.position.set(...pos); if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  const torso = new THREE.Group(); torso.position.set(0, 1.7, 0); root.add(torso);
  part(torso, sph, skin, [0, .36, 0], [.32, .48, .22]); // neck/upper torso base
  part(torso, sph, suit, [0, .32, 0], [.355, .43, .255]);
  part(torso, sph, suit, [0, -.02, .012], [.32, .26, .25]);
  part(torso, sph, suitLight, [0, .38, .218], [.17, .055, .025]);
  part(torso, sph, accent, [0, .02, .255], [.045, .035, .012]);
  part(torso, capsule(.12, .13), skin, [0, .78, 0], null);

  const hips = new THREE.Group(); hips.position.set(0, 1.55, 0); root.add(hips);
  part(hips, sph, suit, [0, -.08, 0], [.34, .19, .235]);
  const leftLeg = new THREE.Group(); leftLeg.position.set(-.19, -.12, 0); hips.add(leftLeg);
  const rightLeg = new THREE.Group(); rightLeg.position.set(.19, -.12, 0); hips.add(rightLeg);
  for (const leg of [leftLeg, rightLeg]) {
    part(leg, capsule(.115, .44), suit, [0, -.35, 0], null);
    const knee = new THREE.Group(); knee.position.set(0, -.7, 0); leg.add(knee);
    part(knee, sph, suit, [0, -.025, 0], [.115, .13, .115]);
    part(knee, capsule(.085, .48), suit, [0, -.34, 0], null);
    part(knee, sph, shoe, [0, -.65, .09], [.12, .085, .2]);
    part(knee, sph, shoe, [0, -.64, .23], [.115, .055, .1]);
    if (leg === leftLeg) leg.userData.knee = knee; else leg.userData.knee = knee;
  }

  const leftArm = new THREE.Group(); leftArm.position.set(-.36, 2.34, 0); root.add(leftArm);
  const rightArm = new THREE.Group(); rightArm.position.set(.36, 2.34, 0); root.add(rightArm);
  for (const [arm, sign] of [[leftArm,-1],[rightArm,1]]) {
    part(arm, capsule(.085, .34), suit, [sign * .015, -.26, 0], null);
    part(arm, sph, suitLight, [sign * .015, -.08, 0], [.095, .11, .105]);
    const elbow = new THREE.Group(); elbow.position.set(0, -.56, 0); arm.add(elbow);
    part(elbow, capsule(.066, .32), skin, [0, -.24, 0], null);
    part(elbow, sph, skin, [0, -.53, .015], [.078, .09, .075]);
    part(elbow, sph, skin, [0, -.64, .025], [.085, .075, .06]);
    arm.userData.elbow = elbow;
  }

  const head = new THREE.Group(); head.position.set(0, 2.72, 0); root.add(head);
  part(head, sph, skin, [0, .08, 0], [.285, .35, .25]);
  part(head, sph, skin, [0, -.14, .085], [.20, .13, .20]);
  part(head, sph, hairDark, [0, .28, -.025], [.30, .22, .27]);
  part(head, sph, hair, [0, .30, .015], [.295, .23, .26]);
  // Bangs and side locks
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .105;
    const bang = part(head, sph, hair, [x, .13 - Math.abs(i - 2) * .018, .205], [.072, .17, .085]);
    bang.rotation.z = (i - 2) * -.12;
  }
  part(head, sph, hair, [-.265, -.02, -.035], [.085, .34, .11]);
  part(head, sph, hair, [.265, -.02, -.035], [.085, .34, .11]);
  part(head, capsule(.055, .42), hairDark, [-.25, -.42, -.01], null);
  part(head, capsule(.055, .42), hairDark, [.25, -.42, -.01], null);
  for (const x of [-.112, .112]) {
    part(head, sph, white, [x, .07, .215], [.066, .078, .035]);
    part(head, sph, eye, [x, .065, .246], [.036, .055, .018]);
    part(head, sph, white, [x - .012, .087, .26], [.012, .018, .008]);
  }
  part(head, sph, accent, [0, -.04, .244], [.018, .018, .015]);
  const mouth = part(head, sph, hairDark, [0, -.115, .236], [.035, .009, .009]);
  mouth.scale.y = .5;
  for (const side of [-1, 1]) {
    const clip = part(head, sph, shoe, [side * .28, .18, 0], [.045, .065, .035]); clip.rotation.z = side * -.4;
    part(head, sph, accent, [side * .30, .18, .025], [.018, .028, .016]);
  }
  return { root, torso, head, leftLeg, rightLeg, leftKnee: leftLeg.userData.knee, rightKnee: rightLeg.userData.knee, leftArm, rightArm, leftElbow: leftArm.userData.elbow, rightElbow: rightArm.userData.elbow };
}
