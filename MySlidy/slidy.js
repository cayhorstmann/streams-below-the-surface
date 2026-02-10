'use strict';

/*

  By default, mouse clicks are disabled. To enable, set

  csh_mouse_clicks_enabled = true

  By default, all ul with no other class are set to incremental.
  Disable globally by setting

  csh_incremental_disabled = true

  or per ul element by setting some other class such as notincremental

  By default, all links to external pages with no explicit target 
  are set to target _blank, making them open in a new tab

  Disable globally by setting

  csh_new_tab_disabled = true

  or per a element by setting target to _self

  If you include ../../MySlidy/qrcode.js, a bar code of the URL is placed on each slide
  
*/

if (typeof csh_mouse_click_enabled === 'undefined' || !csh_mouse_click_enabled) {
  w3c_slidy.mouse_click_enabled = false
}

window.addEventListener('load', function () {
  
  if (typeof csh_incremental_disabled === 'undefined' || csh_incremental_disabled === false) {
    for (const element of document.getElementsByTagName('ul')) {
      if (element.classList.length === 0)
        element.classList.add('incremental')
    }
    for (const element of document.getElementsByTagName('ol')) {
      if (element.classList.length === 0)
        element.classList.add('incremental')
    }
  }
  if (typeof csh_new_tab_disabled === 'undefined' || csh_new_tab_disabled === false) {
    for (const element of document.getElementsByTagName('a')) {
      if (!element.getAttribute('href').startsWith('#') && !element.getAttribute('target')) {
        element.setAttribute('target', '_blank')
        element.setAttribute('rel', 'noopener')
      }
    }
  }

  const firstSlide = document.getElementsByClassName('first-slide')[0]
  let instructions = undefined
  const url = document.URL.replace(/(\/index.html)?#\(1\)/, '').replace('file:///home/cay/web/com', 'https://horstmann.com').replace(/#.*$/, '')
  let slideurl = undefined
  for (const element of firstSlide.children) {
    if (element.textContent.startsWith('Slide navigation')) instructions = element
    else if (element.textContent.startsWith('http')) slideurl = element
  }
  if (typeof QRCode !== 'undefined') {
    const qrcode = document.createElement('div')
    qrcode.id = 'qrcode'
    qrcode.classList.add("background")
    new QRCode(qrcode, {
      text: url,
      width: 192,
      height: 192,
      colorDark: "#303040"
    })
    // firstSlide.insertBefore(qrcode, firstSlide.children[firstSlide.childElementCount - 2])
    firstSlide.before(qrcode)
  }
  if (instructions === undefined) {
    instructions = document.createElement('blockquote')
    instructions.innerHTML = 'Slide navigation: Forward with <kbd>space bar</kbd>, <kbd>→</kbd>, or swipe left. Backwards with <kbd>←</kbd> or swipe right. Switch slides with <kbd>PgDn</kbd> and <kbd>PgUp</kbd>.'
    firstSlide.insertBefore(instructions, firstSlide.children[firstSlide.childElementCount - 2])
  }
  if (slideurl === undefined) {
    slideurl = document.createElement('p')

    slideurl.innerHTML = `<a href=${url}>${url}</a>`
    instructions.before(slideurl)
  }

})

// TODO Use progress indicator https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress

window.addEventListener('load', e => {
  let counter = 0
  let h1s = document.getElementsByTagName('h1')
  document.title = h1s[0].textContent
  for (const h1 of h1s) {
    counter++;
    /*
    let span = document.createElement('span')
    span.textContent = counter + '/' + h1s.length
    span.classList.add('pageCounter')
    h1.appendChild(span)
    */
    var progress = document.createElement('div')
    progress.classList.add('progress')
    /*
    var child = document.createElement('div')
    child.style.width = (100 - (counter - 1) * 100 / h1s.length) + '%'
    progress.appendChild(child)
    */

    /*
    for (let i = 1; i <= h1s.length; i++) {
      var box = document.createElement('div');
      if (i <= counter) box.classList.add('completed')
      progress.appendChild(box)
      }
    */

    const bar = document.createElement('progress')
    bar.setAttribute('max', h1s.length)
    bar.value = counter
    progress.appendChild(bar)
    h1.after(progress)
  }})
