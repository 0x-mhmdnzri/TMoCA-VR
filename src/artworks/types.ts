// Display slots belong to the building; artworks are content placed in them. Neither knows how the other is drawn.
export type Text={fa:string,en?:string}
export type FrameStyle='black-wood'|'oak'|'white-float'|'aluminium'|'none'
// contain: the image keeps its proportions inside the slot and a mat fills the rest; frame: the frame shrinks to the image inside the slot.
export type Fit='frame'|'contain'
export interface ArtworkSlot{
 id:string
 galleryId:string
 levelId:string
 wallId:string
 position:[number,number,number]                // centre of the slot on the wall surface, metres
 rotation:[number,number,number,number]         // quaternion; local +z leaves the wall
 widthMeters:number                             // largest outer frame size the wall takes
 heightMeters:number
 frameStyle:FrameStyle
 fit:Fit
 artworkId:string|null
 plaqueId:string
 lightIds:number[]                               // indices into the fixture list
 isEnabled:boolean
 layer:'VERIFIED_ARCHITECTURE'|'INTERPRETIVE_ARCHITECTURE'
}
export interface Artwork{
 id:string
 title:Text
 artist:Text
 creationYear?:string
 historicalPeriod?:string
 artisticMovement?:string
 medium?:string
 dimensions?:string
 widthMeters?:number                             // physical size of the work itself; when absent the slot decides
 heightMeters?:number
 description:Text
 historicalContext?:Text
 imageUrl:string                                 // URL, or generated:placeholder-N for the invented compositions
 thumbnailUrl?:string
 attribution?:string
 rightsInformation?:string
 placeholder?:boolean                            // true for invented compositions that are not works of the collection
 createdAt:string
 updatedAt:string
}
export interface ArtworkPlaque{
 id:string
 artworkSlotId:string
 localPosition:[number,number,number]            // from the slot centre, metres, in the slot frame
 widthMeters:number
 heightMeters:number
 placement:'LEFT'|'RIGHT'
 interactive:boolean
}
// One saved state of a slot, kept so that a curator can go back.
export interface SlotVersion{slotId:string,savedAt:string,slot:Partial<ArtworkSlot>,artwork:Artwork|null,plaque:Partial<ArtworkPlaque>|null,imageKey:string|null}
export interface Catalogue{slots:Record<string,Partial<ArtworkSlot>>,plaques:Record<string,Partial<ArtworkPlaque>>,artworks:Artwork[]}
