const { validateXmlAgainstXsd } = require('./validateXmlAgainstXsd');

const validateGlycoTrackXmlAgainstXsd = (xml: string, xsdPath: string) => {
  return validateXmlAgainstXsd(xml, xsdPath);
};

module.exports = { validateGlycoTrackXmlAgainstXsd };
