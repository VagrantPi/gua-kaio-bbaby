import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { Physics2DPlugin } from 'gsap/Physics2DPlugin'
import { Flip } from 'gsap/Flip'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'

gsap.registerPlugin(ScrollTrigger, SplitText, MorphSVGPlugin, Physics2DPlugin, Flip, Draggable, InertiaPlugin)

export { gsap, ScrollTrigger, SplitText, MorphSVGPlugin, Physics2DPlugin, Flip, Draggable }
