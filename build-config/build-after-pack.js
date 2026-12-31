const { afterPack } = require('./deps')

const fs = require('fs').promises

// https://github.com/electron-userland/electron-builder/issues/4630
// https://github.com/electron-userland/electron-builder/issues/4630#issuecomment-782020139

module.exports = async(context) => {
  await afterPack()
  const { electronPlatformName, appOutDir } = context
  if (electronPlatformName !== 'darwin') return
  const {
    productFilename,
    info: {
      _metadata: { macLanguagesInfoPlistStrings },
    },
  } = context.packager.appInfo

  const resPath = `${appOutDir}/${productFilename}.app/Contents/Resources`

  // 创建APP语言包文件
  return Promise.all(
    Object.entries(macLanguagesInfoPlistStrings).map(async([lang, config]) => {
      // An unpacked Electron distribution may omit empty localization folders.
      const languageDir = `${resPath}/${lang}.lproj`
      await fs.mkdir(languageDir, { recursive: true })
      let infos = Object.entries(config).map(([k, v]) => `"${k}" = "${v}";`).join('\n')
      return fs.writeFile(`${languageDir}/InfoPlist.strings`, infos)
    }),
  )
}
