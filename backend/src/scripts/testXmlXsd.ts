import fs = require('fs');
import path = require('path');

const { validateGlycoTrackXmlAgainstXsd } = require('../xml/validateGlycoTrackXmlAgainstXsd');

const xsdPath = path.resolve(__dirname, '../xsd/glycotrack-export.xsd');
const examplesPath = path.resolve(__dirname, '../../examples/xml');

const validateExample = (filename: string) => {
  const xml = fs.readFileSync(path.join(examplesPath, filename), 'utf8');
  return validateGlycoTrackXmlAgainstXsd(xml, xsdPath);
};

const validExample = validateExample('exemplo-valido.xml');
const invalidExample = validateExample('exemplo-invalido.xml');

console.log(`exemplo-valido.xml: ${validExample.valid}`);
console.log(`exemplo-invalido.xml: ${invalidExample.valid}`);

if (!validExample.valid) {
  console.error(validExample.errors);
}

if (invalidExample.valid) {
  console.error('O exemplo inválido foi aceite pelo XSD.');
}

const validContract = validExample.success === true
  && validExample.validacaoXsd === true
  && validExample.message === 'XML validado com sucesso contra o XSD.';
const invalidContract = invalidExample.success === false
  && invalidExample.validacaoXsd === false
  && invalidExample.message === 'XML inválido segundo o XSD.'
  && invalidExample.errors.length > 0;

if (!validExample.valid || invalidExample.valid || !validContract || !invalidContract) {
  process.exitCode = 1;
}
