/*

  TODO

  API:
  * Absolute placement (in em), could of course be in styles, or param of addNode
  * What about box, etc.? 
  
  Implementation:
  * Fix bent arrows
  * Pointer arrows should actually start from center
  * Callout
  * Array
*/

'use strict'

let pxPerEm;

const htmlToNode = html => {
  const template = document.createElement('template')
  template.innerHTML = html
  return template.content.firstChild
}

const svgToNode = svg => {
  const tempDiv = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  tempDiv.innerHTML = svg
  return tempDiv.firstChild
}

/*
  Gets the extent of an array of elements
*/
const getExtent = elements => {
  const result = {
    width: 0,
    height: 0
  }
  for (let i = 0; i < elements.length; i++) {
    const bounds = getBounds(elements[i])
    result.width = Math.max(result.width, bounds.x + bounds.width)
    result.height = Math.max(result.height, bounds.y + bounds.height)
  }
  return result
}

/*
  Gets the extent of an SVG of element
*/
const getSVGExtent = svg => {
  const elements = svg.children
  const result = {
    width: 0,
    height: 0
  }
  for (let i = 0; i < elements.length; i++) {
    const bounds = elements[i].getBBox()
    result.width = Math.max(result.width, bounds.x + bounds.width)
    result.height = Math.max(result.height, bounds.y + bounds.height)
  }
  return result
}

// TODO: Cache
const getScaleFactor = () => {
  let computedStyle = window.getComputedStyle(document.documentElement)
  let transform = computedStyle.transform
  if (transform !== 'none' && transform !== '') {
    let m = transform.match(/[0-9.]+/g);
    return m[0]
  }
  else
    return 1
}

/*
  Gets the bounds of a DOM element in the arena in em
*/
const getBounds = e => {
  let outer = e.closest('.arenaContainer')
  const pxToEm = x => {
    pxPerEm = parseFloat(window.getComputedStyle(document.documentElement).fontSize)
    return x / pxPerEm / getScaleFactor()
  }
  if (!outer) {
    outer = document.getElementsByClassName('arenaContainer')[0]
    outer.appendChild(e)
    const result = { x: 0, y: 0, width: pxToEm(e.scrollWidth), height: 0 }
    outer.removeChild(e)
    return result
  }
  const outerRect = outer.getBoundingClientRect()
  const innerRect = e.getBoundingClientRect()
  return {
    x: pxToEm(innerRect.left - outerRect.left),
    y: pxToEm(innerRect.top - outerRect.top),
    width: pxToEm(e.scrollWidth), // client width is clipped to parent
    height: pxToEm(e.scrollHeight)
  }
}


class Diagram {
  #arena
  #pixelsPerEm
  #connectorArena
  #arenaTopLevelNodes = []
  #connectors = []

  /*
    Resizes the arena and connectors to hold all elements.
  */
  #resize() {
    const extent = getExtent(this.#arenaTopLevelNodes)
    const connectorArenaBounds = getSVGExtent(this.#connectorArena)
    const height = Math.max(extent.height, connectorArenaBounds.height)
    const width = Math.max(extent.width, connectorArenaBounds.width)
    if (height == 0 || width == 0) return; // TODO: Happens in Slidy
    this.#connectorArena.setAttribute('viewBox', `0 0 ${width} ${height}`)
    this.#connectorArena.style.width = width + 'rem'
    this.#connectorArena.style.height = height + 'rem'

    this.#arena.style.width = width + 'rem'
    this.#arena.style.height = height + 'rem'
    this.#arena.parentNode.style.width = width + 'rem'
    this.#arena.parentNode.style.height = height + 'rem'
  }

  // Recompute the connectors
  #recomputeConnectors() {
    this.#connectorArena.innerHTML = ''
    for (const c of this.#connectors) {
      this.#connectorArena.appendChild(c())
    }
    this.#resize()
  }

  
  
  constructor() {
    const container = document.createElement('div')
    container.classList.add('arenaContainer')
    this.#arena = document.createElement('div')
    container.appendChild(this.#arena)
    const nodeResizeObserver = new ResizeObserver(entries => {
      this.#recomputeConnectors()
    })

    nodeResizeObserver.observe(this.#arena)
    this.#connectorArena = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    this.#connectorArena.style.pointerEvents = 'none'
    container.appendChild(this.#connectorArena)
    document.currentScript.parentNode.appendChild(container)    
  }

  add(node) {
    this.#arenaTopLevelNodes.push(node)
    this.#arena.appendChild(node)
    this.#resize()
  }

  connect(makeSVG, ...nodes) {
    for (let i = 0; i < nodes.length; i += 2) {
      const from = nodes[i]
      const to = nodes[i + 1]
      const connector = makeSVG(from, to)
      this.#connectorArena.appendChild(connector)
      this.#connectors.push(() => makeSVG(from, to))
      this.#resize()
    }
  }

  caption(words, anchor) {
    const wordBox = document.createElement('div')
    const innerWordBox = document.createElement('div')
    innerWordBox.textContent = words
    wordBox.appendChild(innerWordBox)
    wordBox.classList.add('caption')
    this.#arena.appendChild(wordBox)
    const attachmentLambda = () => {    
      const XDIST = 1
      const YDIST = 1
      const anchorBounds = getBounds(anchor)
      const x = anchorBounds.x + anchorBounds.width + XDIST
      wordBox.style.left = x + 'rem'
      const wordBounds = getBounds(wordBox)
      const y = anchorBounds.y - wordBounds.height - YDIST
      wordBox.style.top = y + 'rem'
      const DOFFSET = 0.7
      const DHEIGHT = 0.4
      const x1 = anchorBounds.x + anchorBounds.width
      const y1 = anchorBounds.y
      const x2 = wordBounds.x
      const y2 = y + wordBounds.height - DOFFSET
      const x3 = x2
      const y3 = y2 + DHEIGHT
      const color = window.getComputedStyle(wordBox).getPropertyValue('background-color')
      const pointer = `M ${x1} ${y1} L ${x2} ${y2} L ${x3} ${y3} Z`
      const attachment = svgToNode(`<g><path d="${pointer}" fill="${color}"/></g>`)
      return attachment
    }
    this.#connectors.push(attachmentLambda)
    this.#resize()
  }
}

// API

const addDiagram = (diagramLambda) => {
  const diagram = new Diagram()
  diagramLambda(diagram)
}

const text = (styles, content) => {
  const node = document.createElement('span')
  node.textContent = content
  node.style.padding = '0.2em'
  Object.assign(node.style, styles)
  return node
}

const hbox = (styles, ...children) => {
  const node = document.createElement('div')
  node.classList.add('hbox')
  Object.assign(node.style, styles)
  node.append(...children)
  return node
}

const vbox = (styles, ...children) => {
  const node = document.createElement('div')
  node.classList.add('vbox')
  Object.assign(node.style, styles)
  node.append(...children)
  return node
}

const hgap = (n) => {
  const node = document.createElement('div')
  node.style.minWidth = n + 'px'
  return node
}

const vgap = (n) => {
  const node = document.createElement('div')
  node.style.minHeight = n + 'px'
  return node
}



const bentArrow = (from, to) => {
  const arrowWidth = 0.4
  const fromBounds = getBounds(from)
  const toBounds = getBounds(to)

  // TODO different orientations
  const x1 = fromBounds.x + fromBounds.width
  const y1 = fromBounds.y + fromBounds.height / 2
  // TODO Weird to first subtract and then add arrowWidth
  const x2 = toBounds.x - 2 * arrowWidth
  const y2 = toBounds.y + toBounds.height / 2
  const xmid = (x1 + x2) / 2
  const lines = `M ${x1} ${y1} L ${xmid} ${y1} L ${xmid} ${y2} L ${x2 + 2 * arrowWidth} ${y2}`
  const arrow = `M ${x2 + 2 * arrowWidth} ${y2} L ${x2 + arrowWidth} ${y2 - arrowWidth / 2} L ${x2 + arrowWidth} ${y2 + arrowWidth / 2} Z`
  return svgToNode(`<g><path d="${lines}" stroke="black" stroke-width="0.075" fill="none"/><path d="${arrow}" fill="black"/></g>`)

}

// TODO Goes from the center of from to the top left of to
const pointer = (from, to) => {
  // TODO attachments
  const arrowWidth = 0.4
  const attachmentHeight = 0.6
  const attachmentWidth = 0.40
  const maxCWidth = 3
  const minDelta = 2
  const maxDelta = 6
  const fromBounds = getBounds(from)
  const toBounds = getBounds(to)
  const outerFromBounds = fromBounds // getBounds(from.parentNode.parentNode)
  const forward = fromBounds.x + fromBounds.width <= toBounds.x
  const x1 = fromBounds.x + fromBounds.width / 2
  const y1 = fromBounds.y + fromBounds.height / 2

  const x1outer = outerFromBounds.x + outerFromBounds.width + attachmentWidth
  const initial = `M ${x1} ${y1} L ${x1outer} ${y1}`
  let curve
  let arrow

  let attachment = 1

  let attachmentY = forward
    ? attachmentHeight
    : attachmentHeight * 3 / 2 // So that forward/backwards arrows don't cross
  // For narrow height objects, add all arrows in the middle
  if (toBounds.height < 2 * attachmentY) {
    attachmentY = toBounds.height / 2
    attachment = 1
  }

  const y2 = toBounds.y + attachmentY * attachment

  if (forward) {
    // S-shaped
    const x2 = toBounds.x - 2 * arrowWidth

    const cp1x = x1outer + Math.abs(y2 - y1) * 0.5
    const cp1y = y1
    const cp2x = x2 - Math.abs(y2 - y1) * 0.5
    const cp2y = y2
    curve = `C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2} L ${x2 + arrowWidth} ${y2}`
    arrow = `M ${x2 + 2 * arrowWidth} ${y2} L ${x2 + arrowWidth} ${y2 - arrowWidth / 2} L ${x2 + arrowWidth} ${y2 + arrowWidth / 2} Z`
  } else if (toBounds.x + toBounds.width > fromBounds.x || y2 < outerFromBounds.y || y2 > outerFromBounds.y + outerFromBounds.height) {
    // Reverse C-shaped
    const x2 = toBounds.x + toBounds.width + 2 * arrowWidth
    const xmax = Math.max(x1outer, x2)
    const xmid = xmax + Math.min(maxCWidth, Math.abs(y1 - y2) * 0.25)
    const ymid = (y1 + y2) / 2
    curve = `L ${xmax} ${y1} Q ${xmid} ${y1}, ${xmid} ${ymid} Q ${xmid} ${y2}, ${xmax} ${y2} L ${x2 - arrowWidth} ${y2}`
    arrow = `M ${x2 - 2 * arrowWidth} ${y2} L ${x2 - arrowWidth} ${y2 - arrowWidth / 2} L ${x2 - arrowWidth} ${y2 + arrowWidth / 2} Z`
  } else {
    // Reverse C to start of outerFromBounds, then Bézier
    const outerYmid = outerFromBounds.y + outerFromBounds.height / 2
    const delta = minDelta + (maxDelta - minDelta) * Math.abs(y1 / outerYmid - 1)
    const x3 = outerFromBounds.x - delta
    const y3 = y1 > outerFromBounds.y + outerFromBounds.height / 2
      ? outerFromBounds.y + outerFromBounds.height + delta
      : outerFromBounds.y - delta
    const xmid = x1outer + Math.min(maxCWidth, Math.abs(y1 - y3) * 0.25)
    const ymid = (y1 + y3) / 2

    const x2 = toBounds.x + toBounds.width + 2 * arrowWidth

    const cp1x = x3 - Math.abs(y2 - y3) * 0.5
    const cp1y = y3
    const cp2x = x2 + Math.abs(y2 - y3) * 0.5
    const cp2y = y2
    curve = `Q ${xmid} ${y1}, ${xmid} ${ymid} Q ${xmid} ${y3}, ${x1outer} ${y3} L ${x3} ${y3} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${x2} ${y2} L ${x2 - arrowWidth} ${y2}`
    arrow = `M ${x2 - 2 * arrowWidth} ${y2} L ${x2 - arrowWidth} ${y2 - arrowWidth / 2} L ${x2 - arrowWidth} ${y2 + arrowWidth / 2} Z`
  }

  return svgToNode(`<g><path d="${initial} ${curve}" stroke="black" stroke-width="0.075" fill="none"/><path d="${arrow}" fill="black"/></g>`)
}

