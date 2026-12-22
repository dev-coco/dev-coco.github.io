

const i18n = {
  zh: {
    noMatchingSheet: '未找到匹配工作表',
    hidden: '已隐藏',
    formulaOriginal: '查看原始单行公式',
    formulaFormat: '一键公式格式化'
  },

  en: {
    noMatchingSheet: 'No matching sheets found',
    hidden: 'Hidden',
    formulaOriginal: 'View original formula',
    formulaFormat: 'Format Formula'
  }
}

const currentLang = document.documentElement.lang.slice(0, 2) || 'zh'

function t (key) {
  return i18n[currentLang]?.[key] || i18n.zh[key] || key
}

const header = document.querySelector('.site-header')
const progressBar = document.querySelector('.scroll-progress')
const mobileBtn = document.querySelector('.mobile-menu-btn')

function onScroll () {
  const scrollTop = window.scrollY || document.documentElement.scrollTop
  if (header) {
    header.classList.toggle('scrolled', scrollTop > 16)
  }
  if (progressBar) {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0
    progressBar.style.width = pct + '%'
  }
}

window.addEventListener('scroll', onScroll, { passive: true })
onScroll()

if (mobileBtn && header) {
  mobileBtn.addEventListener('click', () => {
    header.classList.toggle('menu-open')
  })
  document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => header.classList.remove('menu-open'))
  })
}

const revealEls = document.querySelectorAll('.reveal')
if (revealEls.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          io.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
  )
  revealEls.forEach(el => io.observe(el))
} else {
  revealEls.forEach(el => el.classList.add('is-visible'))
}

document.querySelectorAll('.bento-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    card.style.setProperty('--my', `${e.clientY - rect.top}px`)
  })
})

document.querySelectorAll('.faq-trigger').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item')
    const body = item.querySelector('.faq-body')
    const isOpen = item.classList.contains('open')

    document.querySelectorAll('.faq-item.open').forEach(openItem => {
      if (openItem !== item) {
        openItem.classList.remove('open')
        openItem.querySelector('.faq-body').style.maxHeight = null
      }
    })

    item.classList.toggle('open', !isOpen)
    body.style.maxHeight = !isOpen ? body.scrollHeight + 'px' : null
  })
})

const playground = document.getElementById('sheet-playground')
if (playground) {
  const colLetters = ['A', 'B', 'C', 'D', 'E']
  const tbody = document.getElementById('demo-sheet-body')
  const tabsBar = document.getElementById('demo-sheet-tabs')
  const panelList = document.getElementById('demo-panel-list')
  const panelSearch = document.getElementById('demo-panel-search')
  const filterHidden = document.getElementById('demo-filter-hidden')
  const focusToggle = document.getElementById('demo-focus-toggle')
  const swatchesWrap = document.getElementById('demo-focus-swatches')
  const cellBadge = document.getElementById('demo-cell-badge')
  const formulaPreview = document.getElementById('demo-formula-preview')

  let currentSheetIdx = 0
  let activeRow = 2
  let activeCol = 3
  let focusEnabled = true
  const focusColors = ['#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4']
  let activeColor = '#3b82f6'

  function renderGrid () {
    const sheet = sheetsData[currentSheetIdx]
    let html = '<tr class="is-header"><th class="row-num">1</th>'
    sheet.headers.forEach((h, ci) => {
      html += `<td data-r="0" data-c="${ci}">${h}</td>`
    })
    html += '</tr>'

    sheet.rows.forEach((row, ri) => {
      const rNum = ri + 2
      html += `<tr><th class="row-num">${rNum}</th>`
      row.forEach((val, ci) => {
        const isNum = val.startsWith('¥') || /^\d[\d,]*$/.test(val)
        if (val.includes('|')) {
          const [label, cls] = val.split('|')
          html += `<td class="status-cell" data-r="${ri + 1}" data-c="${ci}"><span class="status-pill ${cls}">${label}</span></td>`
        } else {
          html += `<td class="${isNum ? 'num' : ''}" data-r="${ri + 1}" data-c="${ci}">${val}</td>`
        }
      })
      html += '</tr>'
    })
    tbody.innerHTML = html

    tbody.querySelectorAll('td').forEach(td => {
      td.addEventListener('click', () => {
        activeRow = Number(td.dataset.r)
        activeCol = Number(td.dataset.c)
        applyFocusHighlight()
      })
      td.addEventListener('mouseenter', () => {
        activeRow = Number(td.dataset.r)
        activeCol = Number(td.dataset.c)
        applyFocusHighlight()
      })
    })

    applyFocusHighlight()
  }

  function applyFocusHighlight () {
    const sheet = sheetsData[currentSheetIdx]
    tbody.querySelectorAll('td').forEach(td => {
      td.classList.remove('focus-band', 'is-active-cell')
      const r = Number(td.dataset.r)
      const c = Number(td.dataset.c)
      if (r === activeRow && c === activeCol) {
        td.classList.add('is-active-cell')
      } else if (focusEnabled && (r === activeRow || c === activeCol)) {
        td.classList.add('focus-band')
      }
    })

    if (cellBadge) {
      cellBadge.textContent = `${colLetters[activeCol]}${activeRow + 1}`
    }
    if (formulaPreview) {
      if (activeRow === 0) {
        formulaPreview.textContent = sheet.headers[activeCol]
      } else {
        const rawVal = sheet.rows[activeRow - 1][activeCol].split('|')[0]
        formulaPreview.textContent = activeCol === 3 ? sheet.formulaSample : rawVal
      }
    }
  }

  function renderTabs () {
    tabsBar.innerHTML = sheetsData
      .map(
        (s, idx) =>
          `<button type="button" class="sheet-tab ${idx === currentSheetIdx ? 'active' : ''} ${s.hidden ? 'hidden-tab' : ''}" data-idx="${idx}">
              <span class="sheet-tab-dot" style="background:${s.color}"></span>
              ${s.name}
            </button>`
      )
      .join('')

    tabsBar.querySelectorAll('.sheet-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        currentSheetIdx = Number(btn.dataset.idx)
        activeRow = 1
        activeCol = 0
        renderTabs()
        renderPanelList()
        renderGrid()
      })
    })
  }

  function renderPanelList () {
    const keyword = (panelSearch.value || '')
      .replace(/^'|'![A-z].+/g, '')
      .trim()
      .toLowerCase()
    const onlyVisible = filterHidden.checked

    const filtered = sheetsData.map((s, idx) => ({ ...s, idx })).filter(s => (!onlyVisible || !s.hidden) && s.name.toLowerCase().includes(keyword))

    if (!filtered.length) {
      panelList.innerHTML = `<li class="panel-sheet-item" style="justify-content:center;color:#9aa59d;">${t('noMatchingSheet')}</li>`
      return
    }

    panelList.innerHTML = filtered
      .map(
        s =>
          `<li class="panel-sheet-item ${s.idx === currentSheetIdx ? 'active' : ''}" data-idx="${s.idx}">
              <span class="color-dot-sm" style="background:${s.color}"></span>
              <span>${s.name}${s.hidden ? `(${t('hidden')})` : ''}</span>
            </li>`
      )
      .join('')

    panelList.querySelectorAll('.panel-sheet-item').forEach(item => {
      item.addEventListener('click', () => {
        currentSheetIdx = Number(item.dataset.idx)
        activeRow = 1
        activeCol = 0
        renderTabs()
        renderPanelList()
        renderGrid()
      })
    })
  }

  function renderSwatches () {
    swatchesWrap.innerHTML = focusColors.map(c => `<button type="button" class="focus-swatch-btn ${c === activeColor ? 'active' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')

    swatchesWrap.querySelectorAll('.focus-swatch-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeColor = btn.dataset.color
        document.documentElement.style.setProperty('--focus-color', activeColor)
        swatchesWrap.querySelectorAll('.focus-swatch-btn').forEach(b => b.classList.remove('active'))
        btn.classList.add('active')
      })
    })
  }

  panelSearch.addEventListener('input', renderPanelList)
  filterHidden.addEventListener('change', renderPanelList)
  focusToggle.addEventListener('change', () => {
    focusEnabled = focusToggle.checked
    applyFocusHighlight()
  })

  renderSwatches()
  renderTabs()
  renderPanelList()
  renderGrid()
}

const dualContainer = document.getElementById('dual-action-showcase')
if (dualContainer) {
  let currentKey = 'extract'
  let currentMode = 'single'

  const inputEl = document.getElementById('dual-io-in')
  const outputEl = document.getElementById('dual-io-out')
  const noteEl = document.getElementById('dual-io-note')

  function renderDual () {
    const data = dualData[currentKey][currentMode]
    inputEl.textContent = data.in
    outputEl.textContent = data.out
    noteEl.textContent = data.note
  }

  dualContainer.querySelectorAll('.dual-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentKey = btn.dataset.key
      dualContainer.querySelectorAll('.dual-tab-btn').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      renderDual()
    })
  })

  dualContainer.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentMode = btn.dataset.mode
      dualContainer.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'))
      btn.classList.add('active')
      renderDual()
    })
  })

  renderDual()
}

const formulaToggleBtn = document.getElementById('formula-lab-toggle')
const formulaOutput = document.getElementById('formula-lab-output')
if (formulaToggleBtn && formulaOutput) {
  let formatted = true
  formulaOutput.textContent = prettyFormula
  formulaToggleBtn.addEventListener('click', () => {
    formatted = !formatted
    formulaOutput.textContent = formatted ? prettyFormula : rawFormula
    formulaToggleBtn.textContent = formatted ? t('formulaOriginal') : t('formulaFormat')
  })
}

const guideSearch = document.getElementById('guide-search')
const filterChips = document.querySelectorAll('.filter-chip')
const guideCards = document.querySelectorAll('.guide-card')

function applyGuideFilters () {
  if (!guideCards.length) return
  const q = (guideSearch?.value || '').trim().toLowerCase()
  const activeChip = document.querySelector('.filter-chip.active')
  const cat = activeChip ? activeChip.dataset.cat : 'all'

  guideCards.forEach(card => {
    const cardCat = card.dataset.cat || ''
    const text = card.textContent.toLowerCase()
    const matchCat = cat === 'all' || cardCat === cat
    const matchQuery = !q || text.includes(q)
    card.style.display = matchCat && matchQuery ? '' : 'none'
  })
}

if (guideSearch) {
  guideSearch.addEventListener('input', applyGuideFilters)
}
filterChips.forEach(chip => {
  chip.addEventListener('click', () => {
    filterChips.forEach(c => c.classList.remove('active'))
    chip.classList.add('active')
    applyGuideFilters()
  })
})

const tocLinks = document.querySelectorAll('.toc-link[href^="#"]')
if (tocLinks.length && 'IntersectionObserver' in window) {
  const targets = Array.from(tocLinks)
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean)

  const spy = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = '#' + entry.target.id
          tocLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === id))
        }
      })
    },
    { rootMargin: '-18% 0px -68% 0px', threshold: 0 }
  )
  targets.forEach(t => spy.observe(t))
}
