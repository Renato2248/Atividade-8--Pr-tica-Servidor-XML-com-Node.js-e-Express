const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const xml2js = require('xml2js');
const app = express();

// Middlewares
app.use(cors());
app.use(bodyParser.text({ type: 'application/xml' }));
app.use(bodyParser.json());

// Arrays para armazenar dados (em produção, use um banco de dados)
let clientes = [];
let compras = [];
let nextClienteId = 1;
let nextCompraId = 1;

// Parser XML
const xmlParser = new xml2js.Parser({ explicitArray: false });
const xmlBuilder = new xml2js.Builder({ rootName: 'response' });

// Helper functions
function jsonToXml(jsonObj, rootName = 'response') {
    const builder = new xml2js.Builder({ rootName });
    return builder.buildObject(jsonObj);
}

function parseXml(xmlString) {
    return new Promise((resolve, reject) => {
        xmlParser.parseString(xmlString, (err, result) => {
            if (err) reject(err);
            else resolve(result);
        });
    });
}

// Middleware para verificar Content-Type
const requireXml = (req, res, next) => {
    if (req.is('application/xml')) {
        next();
    } else {
        res.status(400).send(
            jsonToXml({ error: 'Content-Type deve ser application/xml' })
        );
    }
};

// Rotas

// GET / - Mensagem de boas-vindas em XML
app.get('/', (req, res) => {
    const welcomeMessage = {
        mensagem: 'Bem-vindo ao servidor XML!',
        rotas_disponiveis: {
            rota: [
                'GET / - Mensagem de boas-vindas',
                'POST /clientes - Cadastrar cliente (XML)',
                'GET /clientes - Listar clientes (XML)',
                'POST /compras - Cadastrar compra (XML)',
                'GET /compras - Listar compras (XML)'
            ]
        }
    };
    
    res.set('Content-Type', 'application/xml');
    res.send(jsonToXml(welcomeMessage));
});

// POST /clientes - Cadastrar cliente
app.post('/clientes', requireXml, async (req, res) => {
    try {
        const parsedXml = await parseXml(req.body);
        const clienteData = parsedXml.cliente;
        
        if (!clienteData || !clienteData.nome || !clienteData.email) {
            return res.status(400).send(
                jsonToXml({ error: 'Dados incompletos. Envie nome e email.' })
            );
        }

        // Verificar se email já existe
        const emailExists = clientes.some(c => c.email === clienteData.email);
        if (emailExists) {
            return res.status(400).send(
                jsonToXml({ error: 'Email já cadastrado.' })
            );
        }

        const novoCliente = {
            id: nextClienteId++,
            nome: clienteData.nome,
            email: clienteData.email,
            dataCadastro: new Date().toISOString()
        };

        clientes.push(novoCliente);

        res.set('Content-Type', 'application/xml');
        res.status(201).send(
            jsonToXml({ 
                success: true, 
                message: 'Cliente cadastrado com sucesso!',
                cliente: novoCliente 
            }, 'response')
        );

    } catch (error) {
        res.status(400).send(
            jsonToXml({ error: 'XML inválido ou malformado.' })
        );
    }
});

// GET /clientes - Listar todos os clientes
app.get('/clientes', (req, res) => {
    const clientesResponse = {
        total: clientes.length,
        clientes: {
            cliente: clientes.length > 0 ? clientes : []
        }
    };

    res.set('Content-Type', 'application/xml');
    res.send(jsonToXml(clientesResponse, 'clientes'));
});

// POST /compras - Cadastrar compra
app.post('/compras', requireXml, async (req, res) => {
    try {
        const parsedXml = await parseXml(req.body);
        const compraData = parsedXml.compra;
        
        if (!compraData || !compraData.produto || !compraData.valor || !compraData.clienteId) {
            return res.status(400).send(
                jsonToXml({ error: 'Dados incompletos. Envie produto, valor e clienteId.' })
            );
        }

        const clienteId = parseInt(compraData.clienteId);
        const valor = parseFloat(compraData.valor);

        // Verificar se cliente existe
        const cliente = clientes.find(c => c.id === clienteId);
        if (!cliente) {
            return res.status(404).send(
                jsonToXml({ error: 'Cliente não encontrado.' })
            );
        }

        const novaCompra = {
            id: nextCompraId++,
            produto: compraData.produto,
            valor: valor,
            clienteId: clienteId,
            clienteNome: cliente.nome,
            dataCompra: new Date().toISOString()
        };

        compras.push(novaCompra);

        res.set('Content-Type', 'application/xml');
        res.status(201).send(
            jsonToXml({ 
                success: true, 
                message: 'Compra cadastrada com sucesso!',
                compra: novaCompra 
            }, 'response')
        );

    } catch (error) {
        res.status(400).send(
            jsonToXml({ error: 'XML inválido ou malformado.' })
        );
    }
});

// GET /compras - Listar todas as compras
app.get('/compras', (req, res) => {
    const comprasResponse = {
        total: compras.length,
        compras: {
            compra: compras.length > 0 ? compras : []
        }
    };

    res.set('Content-Type', 'application/xml');
    res.send(jsonToXml(comprasResponse, 'compras'));
});

// Rota para visualizar dados em JSON (para teste)
app.get('/debug', (req, res) => {
    res.json({
        clientes,
        compras
    });
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Acesse: http://localhost:${PORT}`);
    console.log('\nExemplos de XML para teste:');
    console.log('Cadastrar cliente:');
    console.log('<cliente><nome>João Silva</nome><email>joao@email.com</email></cliente>');
    console.log('\nCadastrar compra:');
    console.log('<compra><produto>Notebook</produto><valor>2500.00</valor><clienteId>1</clienteId></compra>');
});