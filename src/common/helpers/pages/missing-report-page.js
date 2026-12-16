import { escapeHtml, page } from './page.js'

const tickIcon =
  '<svg class="icon tick" viewBox="0 0 48 48" aria-hidden="true"><path d="m20.4982206 35.1316726 16.5693951-16.6263345L33.480427 14.86121 20.4982206 27.8434164l-6.3202847-6.3202847-3.5871886 3.6441281 9.9074733 9.9644128ZM23.9532527 48c-3.2766406 0-6.3826145-.6188185-9.3179217-1.8564555-2.9353452-1.2375991-5.48959435-2.9429751-7.66274737-5.1161281-2.17315303-2.1731531-3.87852906-4.7272693-5.11612811-7.6623488C.61881851 30.4300261 0 27.320446 0 24.0363274c0-3.3180546.61991934-6.4359668 1.85975801-9.3537367 1.23987663-2.9177698 2.94885883-5.46938074 5.12694662-7.65483269C9.16475445 4.84226809 11.7158529 3.1246121 14.64 1.87479004 17.5641091.62493001 20.6620166 0 23.9337224 0c3.3233689 0 6.4519858.62344959 9.3858506 1.87034875 2.9338268 1.24693713 5.487924 2.96087308 7.6622918 5.14180783 2.1743677 2.18093476 3.8876583 4.73415892 5.1398719 7.65967262C47.3739122 17.5973428 48 20.7265101 48 24.059331c0 3.2923938-.62493 6.3964318-1.87479 9.3121138-1.2498221 2.9156442-2.9674781 5.4627189-5.152968 7.6412242-2.185452 2.1785054-4.7372337 3.8876964-7.6553452 5.127573C30.3988233 47.3800807 27.2776085 48 23.9532527 48Z"/></svg>'

const errorIcon =
  '<svg class="icon error" viewBox="0 -960 960 960" aria-hidden="true"><path d="m338-290 142-142 142 142 48-48-142-142 142-142-48-48-142 142-142-142-48 48 142 142-142 142 48 48ZM479.68-59q-86.32 0-163.65-32.6-77.32-32.61-134.57-89.86T91.6-316.03Q59-393.35 59-479.86q0-87.41 32.66-164.28Q124.33-721 181.7-778.58q57.38-57.57 134.41-90.49Q393.15-902 479.34-902q87.55 0 164.83 32.85 77.29 32.85 134.57 90.3 57.29 57.46 90.27 134.52Q902-567.26 902-479.46q0 86.74-32.93 163.55-32.92 76.81-90.49 134.2Q721-124.33 644.13-91.66 567.26-59 479.68-59Z"/></svg>'

const fileList = (files) => {
  if (!files.length) {
    return ''
  }

  const items = files
    .map(({ name, size }) => {
      const safeName = escapeHtml(name)
      return `<li><a href="./${encodeURI(name)}">${safeName} - ${size} bytes</a></li>`
    })
    .join('\n')

  return `<div class="panel">
<p>The report folder for this run contains:</p>
<ul class="files">
${items}
</ul>
</div>`
}

export function missingReportPage(files) {
  return page(
    'No report found',
    `<h1>No report found</h1>
<div class="panel">
<p>There isn't a test report available for this test run. This might be caused by a number of things.</p>
<h2>${tickIcon}If the test run passed...</h2>
<ul>
<li>It did not generate a report at the end of the run.</li>
<li>It generated a report but did not upload it at the end of the run</li>
<li>The report was published but did not contain an index.html file</li>
</ul>
<h2>${errorIcon}If the test run failed...</h2>
<p>It may be caused by the points above, as well as:</p>
<ul>
<li>The test run failed to start</li>
<li>The test run crashed before being able to generate and publish a report</li>
<li>The test took longer than 2 hours to run, resulting in it being automatically stopped.</li>
</ul>
</div>
${fileList(files)}`
  )
}
