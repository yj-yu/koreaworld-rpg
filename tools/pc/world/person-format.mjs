// Shared by baked street geometry and live outfits. Keep the wire IDs
// separate from expression timing and the wardrobe's runtime palette so
// a format change invalidates both the pose mesh and the local art pack.
export const surfaces=Object.freeze({
  base:0,skin:1,lips:2,eyes:3,hair:4,brows:5,metal:6,fabric:7,waterline:8
});
export const channels=Object.freeze(['LidHalf','Blink','Look','Joy','BrowUp']);
