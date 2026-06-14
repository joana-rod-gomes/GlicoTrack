import fs = require('fs');
import libxml = require('libxmljs2');

const successMessage = 'XML validado com sucesso contra o XSD.';
const invalidMessage = 'XML inválido segundo o XSD.';

const formatLibxmlError = (error: any) => {
  const location = error?.line ? `Linha ${error.line}${error.column ? `, coluna ${error.column}` : ''}: ` : '';
  const message = String(error?.message || error || 'Erro de validação XSD.').trim();
  return `${location}${message}`;
};

const invalidResult = (errors: string[]) => ({
  success: false,
  valid: false,
  validacaoXsd: false,
  message: invalidMessage,
  errors
});

const validateXmlAgainstXsd = (xml: string, xsdPath: string) => {
  if (!fs.existsSync(xsdPath)) {
    return invalidResult([`Ficheiro XSD não encontrado: ${xsdPath}`]);
  }

  try {
    const xsdDocument = libxml.parseXml(fs.readFileSync(xsdPath, 'utf8'), { nonet: true });
    const xmlDocument = libxml.parseXml(xml, { nonet: true });
    const valid = xmlDocument.validate(xsdDocument);

    if (!valid) {
      return invalidResult(xmlDocument.validationErrors.map(formatLibxmlError));
    }

    return {
      success: true,
      valid: true,
      validacaoXsd: true,
      message: successMessage,
      errors: []
    };
  } catch (error) {
    return invalidResult([formatLibxmlError(error)]);
  }
};

module.exports = {
  validateXmlAgainstXsd
};
