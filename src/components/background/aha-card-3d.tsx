import { ExtrudeGeometry, Shape, ShapeGeometry } from "three";
import type { Group, Texture } from "three";
import type { Ref } from "react";

export const CARD_WIDTH = 1;
export const CARD_HEIGHT = 1.5;
export const CARD_THICKNESS = 0.018;

export function createCardGeometries() {
  const x = CARD_WIDTH / 2;
  const y = CARD_HEIGHT / 2;
  const r = 0.035;
  const outline = new Shape();
  outline.moveTo(-x + r, -y);
  outline.lineTo(x - r, -y);
  outline.quadraticCurveTo(x, -y, x, -y + r);
  outline.lineTo(x, y - r);
  outline.quadraticCurveTo(x, y, x - r, y);
  outline.lineTo(-x + r, y);
  outline.quadraticCurveTo(-x, y, -x, y - r);
  outline.lineTo(-x, -y + r);
  outline.quadraticCurveTo(-x, -y, -x + r, -y);

  const face = new ShapeGeometry(outline, 5);
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / CARD_WIDTH + 0.5, position.getY(i) / CARD_HEIGHT + 0.5);
  }

  const edge = new ExtrudeGeometry(outline, { depth: CARD_THICKNESS, bevelEnabled: false, curveSegments: 5 });
  edge.translate(0, 0, -CARD_THICKNESS / 2);
  const sides = edge.groups[1];
  edge.setDrawRange(sides.start, sides.count);
  edge.clearGroups();
  return { face, edge };
}

type CardProps = {
  ref: Ref<Group>;
  shapes: ReturnType<typeof createCardGeometries>;
  front: Texture;
  back: Texture;
};

export function AhaCard3D({ ref, shapes, front, back }: CardProps) {
  return (
    <group ref={ref} visible={false} rotation-order="ZYX">
      <mesh geometry={shapes.face} position-z={CARD_THICKNESS / 2}>
        <meshBasicMaterial map={front} />
      </mesh>
      <mesh geometry={shapes.face} position-z={-CARD_THICKNESS / 2} rotation-y={Math.PI}>
        <meshBasicMaterial map={back} />
      </mesh>
      <mesh geometry={shapes.edge}>
        <meshLambertMaterial color="#bb9990" />
      </mesh>
    </group>
  );
}
